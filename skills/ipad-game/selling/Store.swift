import Capacitor
import StoreKit

/// Sells the one thing there is to buy: the full game. Apple remembers who has bought it,
/// so the game keeps no record of its own and sends nothing to anyone else.
@objc(StorePlugin)
final class StorePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "StorePlugin"
    let jsName = "Store"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "owned", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "price", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buy", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "watch", returnType: CAPPluginReturnCallback)
    ]
    private let till: Till = StorePlugin.chooseTill()
    private var updates: Task<Void, Never>?

    /// Test builds never reach the App Store: on an iPad they have the full game, and the simulator only pretends to buy.
    private static func chooseTill() -> Till {
        #if DEBUG
        return PretendTill()
        #else
        return AppleTill()
        #endif
    }

    /// Bought on another iPad, refunded, or allowed by a parent a while after it was asked for.
    /// The game asks for this once, as it starts, and the call is answered every time.
    @objc func watch(_ call: CAPPluginCall) {
        call.keepAlive = true
        updates?.cancel()
        updates = Task {
            for await update in Transaction.updates {
                if case .verified(let transaction) = update { await transaction.finish() }
                call.resolve()
            }
        }
    }

    deinit { updates?.cancel() }

    @objc func owned(_ call: CAPPluginCall) {
        Task { call.resolve(["owned": await till.isOwned()]) }
    }

    @objc func price(_ call: CAPPluginCall) {
        answer(call) { ["price": try await $0.price()] }
    }

    @objc func buy(_ call: CAPPluginCall) {
        answer(call) { till in
            ["waiting": try await till.buy()]
        }
    }

    @objc func restore(_ call: CAPPluginCall) {
        answer(call) { till in
            ["cancelled": try await till.restore()]
        }
    }

    private func answer(_ call: CAPPluginCall, with ask: @escaping (Till) async throws -> [String: Any]) {
        Task {
            do { call.resolve(try await ask(till)) } catch {
                // The game has its own words for this one: src/view/store.ts.
                var isBlocked = false
                if case Product.PurchaseError.purchaseNotAllowed = error { isBlocked = true }
                call.reject(error.localizedDescription, isBlocked ? "BLOCKED" : nil)
            }
        }
    }
}

private protocol Till {
    func isOwned() async -> Bool
    func price() async throws -> String
    /// Whether it still has to be allowed by a parent.
    func buy() async throws -> Bool
    /// Whether it was called off.
    func restore() async throws -> Bool
}

private struct AppleTill: Till {
    private static let fullGame = "APP_ID.fullgame"
    private struct NotForSale: Error {}

    /// Works without the internet too.
    func isOwned() async -> Bool {
        for await entitlement in Transaction.currentEntitlements {
            if case .verified(let transaction) = entitlement, transaction.productID == Self.fullGame { return true }
        }
        return false
    }

    func price() async throws -> String { try await product().displayPrice }

    func buy() async throws -> Bool {
        guard AppStore.canMakePayments else { throw Product.PurchaseError.purchaseNotAllowed }
        switch try await product().purchase() {
        case .success(.verified(let transaction)):
            await transaction.finish()
            return false
        case .success(.unverified(_, let error)): throw error
        case .pending: return true
        case .userCancelled: return false
        @unknown default: return false
        }
    }

    func restore() async throws -> Bool {
        do { try await AppStore.sync() } catch StoreKitError.userCancelled { return true }
        return false
    }

    private func product() async throws -> Product {
        guard let product = try await Product.products(for: [Self.fullGame]).first else { throw NotForSale() }
        return product
    }
}

#if DEBUG
private final class PretendTill: Till {
    #if targetEnvironment(simulator)
    private var hasBought = false
    #else
    private var hasBought = true
    #endif

    func isOwned() async -> Bool { hasBought }
    func price() async throws -> String { "$2.99" }
    func buy() async throws -> Bool {
        hasBought = true
        return false
    }
    func restore() async throws -> Bool { false }
}
#endif
