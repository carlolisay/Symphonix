import WebKit
import Capacitor
import UIKit
@objc(StudioPrint)
public class StudioPrint: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StudioPrint"
    public let jsName = "StudioPrint"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "print", returnType: CAPPluginReturnPromise)
    ].compactMap { $0 }
    @objc public func print(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let view = self.bridge?.webView else { call.reject("No score"); return }
            let sheet = UIPrintInteractionController.shared
            sheet.printFormatter = view.viewPrintFormatter()
            sheet.present(animated:true) { _,_,_ in call.resolve() }
        }
    }
}
class StudioController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(StudioPrint())
    }
}
