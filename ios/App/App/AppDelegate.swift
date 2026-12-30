import UIKit
import Capacitor
import EventKitUI
import StoreKit

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // キーボードの出し入れで WebView の下が見えたとき、黒ではなく画面の地の色にする
        window?.backgroundColor = UIColor(red: 255 / 255, green: 247 / 255, blue: 222 / 255, alpha: 1)
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        // Called when the app was launched with a url. Feel free to add additional processing here,
        // but if you want the App API to support tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        // Called when the app was launched with an activity, including Universal Links.
        // Feel free to add additional processing here, but if you want the App API to support
        // tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }

}

/// 画面ごとの HTML を開く。日程のページ（/e/<番号>）は、番号によらず1つの HTML を使う。
/// Capacitor の標準は、拡張子のないパスをすべて先頭の index.html で返す。
struct PageRouter: Router {
    var basePath: String = ""

    func route(for path: String) -> String {
        guard URL(fileURLWithPath: path).pathExtension.isEmpty else { return basePath + path }
        let page = path.replacingOccurrences(
            of: "^((/[A-Za-z-]+)?/e)/[^/]+/?$", with: "$1", options: .regularExpression)
        let file = URL(fileURLWithPath: basePath + page).appendingPathComponent("index.html").path
        return FileManager.default.fileExists(atPath: file) ? file : basePath + "/index.html"
    }
}

class AppViewController: CAPBridgeViewController {
    override func router() -> Router {
        PageRouter()
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(CalendarPlugin())
        bridge?.registerPluginInstance(ReviewPlugin())
    }
}

/// iPhone 標準の「評価」の画面を頼む。出すかどうかと回数は iPhone が決める。
@objc(ReviewPlugin)
class ReviewPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "ReviewPlugin"
    let jsName = "Review"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "ask", returnType: CAPPluginReturnPromise)
    ]

    @objc func ask(_ call: CAPPluginCall) {
        // 共有の画面が閉じきるのを待つ
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) {
            if let scene = self.bridge?.viewController?.view.window?.windowScene {
                SKStoreReviewController.requestReview(in: scene)
            }
            call.resolve()
        }
    }
}

/// iPhone 標準の「予定を追加」の画面を、決まった日を入れた状態で開く。保存するかは本人が決める。
/// ほかの予定は読まない。
@objc(CalendarPlugin)
class CalendarPlugin: CAPPlugin, CAPBridgedPlugin, EKEventEditViewDelegate {
    let identifier = "CalendarPlugin"
    let jsName = "Calendar"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "add", returnType: CAPPluginReturnPromise)
    ]
    private let store = EKEventStore()

    @objc func add(_ call: CAPPluginCall) {
        if #available(iOS 17.0, *) {
            // この画面はアプリの外で動くため、許可はいらない
            DispatchQueue.main.async { self.present(call) }
            return
        }
        store.requestAccess(to: .event) { granted, _ in
            DispatchQueue.main.async {
                if granted { self.present(call) } else { call.reject("denied") }
            }
        }
    }

    private func present(_ call: CAPPluginCall) {
        let event = EKEvent(eventStore: store)
        event.title = call.getString("title")
        event.notes = call.getString("notes")
        if let start = call.getDouble("start"), let end = call.getDouble("end") {
            event.startDate = Date(timeIntervalSince1970: start / 1000)
            event.endDate = Date(timeIntervalSince1970: end / 1000)
        } else {
            let format = DateFormatter()
            format.calendar = Calendar(identifier: .gregorian)
            format.locale = Locale(identifier: "en_US_POSIX")
            format.dateFormat = "yyyy-MM-dd"
            guard let day = format.date(from: call.getString("date") ?? "") else {
                call.reject("date")
                return
            }
            event.isAllDay = true
            event.startDate = day
            event.endDate = day
        }
        let editor = EKEventEditViewController()
        editor.eventStore = store
        editor.event = event
        editor.editViewDelegate = self
        bridge?.viewController?.present(editor, animated: true)
        call.resolve()
    }

    func eventEditViewController(
        _ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction
    ) {
        controller.dismiss(animated: true)
    }
}
