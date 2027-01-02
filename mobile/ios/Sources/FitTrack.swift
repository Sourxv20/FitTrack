import UIKit
import CoreLocation
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = RunnerController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}

final class RunnerController: UIViewController, WKNavigationDelegate, WKScriptMessageHandlerWithReply, CLLocationManagerDelegate {
    private let host = "fittrack-pied-five.vercel.app"
    private let gps = CLLocationManager()
    private var session = ""
    private var recording = false
    private var errorCode = 0
    private var pending = [[String: Double]]()

    override func viewDidLoad() {
        super.viewDidLoad()
        gps.delegate = self
        gps.activityType = .fitness
        gps.desiredAccuracy = kCLLocationAccuracyBest
        gps.distanceFilter = kCLDistanceFilterNone
        gps.pausesLocationUpdatesAutomatically = false
        gps.showsBackgroundLocationIndicator = true
        let config = WKWebViewConfiguration()
        config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "FitTrackGPS")
        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.translatesAutoresizingMaskIntoConstraints = false
        view.backgroundColor = .black
        view.addSubview(web)
        let safe = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([web.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            web.topAnchor.constraint(equalTo: safe.topAnchor),
            web.bottomAnchor.constraint(equalTo: safe.bottomAnchor)])
        web.load(URLRequest(url: URL(string: "https://" + host + "/running")!))
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        let trusted = url?.host == host && url?.scheme == "https" && (url?.port ?? 443) == 443
        decisionHandler(action.targetFrame?.isMainFrame == false || trusted ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { stop() }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { stop(); webView.reload() }

    private func stop() {
        gps.stopUpdatingLocation()
        gps.allowsBackgroundLocationUpdates = false
        session = ""
        recording = false
        errorCode = 0
        pending.removeAll()
    }

    private func start() {
        guard !session.isEmpty else { return }
        switch gps.authorizationStatus {
        case .notDetermined: gps.requestWhenInUseAuthorization()
        case .authorizedAlways, .authorizedWhenInUse:
            gps.allowsBackgroundLocationUpdates = recording
            gps.startUpdatingLocation()
        default: errorCode = 1
        }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) { start() }
    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        if (error as? CLError)?.code == .denied { errorCode = 1 }
    }
    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard !session.isEmpty else { return }
        for fix in locations where fix.horizontalAccuracy >= 0 {
            var sample = ["latitude": fix.coordinate.latitude, "longitude": fix.coordinate.longitude,
                          "accuracy": fix.horizontalAccuracy, "timestamp": fix.timestamp.timeIntervalSince1970 * 1000]
            if fix.verticalAccuracy >= 0 { sample["altitude"] = fix.altitude }
            if fix.speed >= 0 { sample["speed"] = fix.speed }
            pending.append(sample)
        }
        if pending.count > 43200 { pending.removeFirst(pending.count - 43200) }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, origin.host == host, origin.protocol == "https",
              origin.port == 0 || origin.port == 443, let data = message.body as? String else {
            replyHandler(nil, "Invalid origin")
            return
        }
        let parts = data.components(separatedBy: ":")
        guard parts.count == 2, UUID(uuidString: parts[1]) != nil else {
            replyHandler(nil, "Invalid command")
            return
        }
        let id = parts[1]
        switch parts[0] {
        case "start", "locate":
            stop()
            session = id
            recording = parts[0] == "start"
            start()
        case "stop": if session == id { stop() }
        case "read":
            let count = session == id ? min(256, pending.count) : 0
            let response: [String: Any] = ["id": id, "points": Array(pending.prefix(count)),
                                           "error": session == id ? errorCode : 3]
            pending.removeFirst(count)
            replyHandler(response, nil)
            return
        default: break
        }
        replyHandler(true, nil)
    }
}
