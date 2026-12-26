import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> UIViewController {
        SidewaysViewController()
    }

    public func updateUIViewController(_ vc: UIViewController, context: Context) {}
}

/// Keeps the game wider than it is tall. iPadOS puts black bars round a landscape-only app on an
/// upright iPad, so the app takes every orientation and turns the game on its side itself.
final class SidewaysViewController: UIViewController {
    private let game = CAPBridgeViewController()

    override func viewDidLoad() {
        super.viewDidLoad()
        addChild(game)
        view.addSubview(game.view)
        game.didMove(toParent: self)
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        let size = view.bounds.size
        let isUpright = size.height > size.width
        // Turning along with the iPad would swing it round twice.
        UIView.performWithoutAnimation {
            game.view.transform = isUpright ? CGAffineTransform(rotationAngle: .pi / 2) : .identity
            game.view.bounds.size = isUpright ? CGSize(width: size.height, height: size.width) : size
            game.view.center = CGPoint(x: view.bounds.midX, y: view.bounds.midY)
        }
    }

    override var childForStatusBarHidden: UIViewController? { game }
    override var childForHomeIndicatorAutoHidden: UIViewController? { game }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .all }
}
