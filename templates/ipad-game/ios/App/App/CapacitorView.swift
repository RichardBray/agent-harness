import SwiftUI
import Capacitor
import WebKit

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> UIViewController {
        SidewaysViewController()
    }

    public func updateUIViewController(_ vc: UIViewController, context: Context) {}
}

/// Fingers only play: they never select anything, so the iPad doesn't bring up its magnifying glass or its menu to copy or translate.
final class GameViewController: CAPBridgeViewController {
    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let configuration = super.webViewConfiguration(for: instanceConfiguration)
        configuration.preferences.isTextInteractionEnabled = false
        return configuration
    }
}

/// Keeps the game wider than it is tall. iPadOS puts black bars round a landscape-only app on an
/// upright iPad, so the app takes every orientation and turns the game on its side itself.
final class SidewaysViewController: UIViewController {
    private let game = GameViewController()
    /// Which way up the game was last held sideways, so that turning the iPad upright never flips it over.
    private var sideways = UIInterfaceOrientation.landscapeRight

    override func viewDidLoad() {
        super.viewDidLoad()
        addChild(game)
        view.addSubview(game.view)
        game.didMove(toParent: self)
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        let size = view.bounds.size
        let isUpright = size.height > size.width && isFullScreen
        let held = view.window?.windowScene?.effectiveGeometry.interfaceOrientation ?? .portrait
        if held.isLandscape { sideways = held }
        let turn = held.isLandscape ? .pi / 2 : sideways.turned - held.turned
        // Turning along with the iPad would swing it round twice.
        UIView.performWithoutAnimation {
            game.view.transform = isUpright ? CGAffineTransform(rotationAngle: turn) : .identity
            game.view.bounds.size = isUpright ? CGSize(width: size.height, height: size.width) : size
            game.view.center = CGPoint(x: view.bounds.midX, y: view.bounds.midY)
        }
    }

    /// A smaller window can be tall while the iPad lies on its side, and there the game stands up straight.
    private var isFullScreen: Bool {
        guard let screen = view.window?.windowScene?.screen.bounds.size else { return true }
        return max(view.bounds.width, view.bounds.height) >= max(screen.width, screen.height) - 1
            && min(view.bounds.width, view.bounds.height) >= min(screen.width, screen.height) - 1
    }

    override var childForStatusBarHidden: UIViewController? { game }
    override var childForHomeIndicatorAutoHidden: UIViewController? { game }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .all }
}

private extension UIInterfaceOrientation {
    /// How far the top of the screen is, clockwise, from the top of the iPad.
    var turned: CGFloat {
        switch self {
        case .landscapeRight: .pi / 2
        case .portraitUpsideDown: .pi
        case .landscapeLeft: -.pi / 2
        default: 0
        }
    }
}
