// TDPVault's Safari native handler (TDP-956). safari.yml installs it over the converter's sample, which only echoes.
// Adapted from apps/browser/src/safari/safari/SafariWebExtensionHandler.swift with two differences: every request
// is completed exactly once, and biometric unlock is reported as unavailable (there is no TDPVault desktop app to
// store a key, so it never reads the keychain). Messages are never logged: they carry copied secrets.
import AppKit
import SafariServices

private let messageKey = "message"
private let hardwareUnavailable = 2

private struct DownloadFile: Decodable {
    struct Options: Decodable { var type: String? }
    var fileName: String
    var blobData: String?
    var blobOptions: Options?
}

class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {

    override init() {
        super.init()
        NSApplication.shared.setActivationPolicy(.accessory)
    }

    func beginRequest(with context: NSExtensionContext) {
        let item = context.inputItems.first as? NSExtensionItem
        let message = item?.userInfo?[messageKey] as? [String: Any]
        let command = message?["command"] as? String
        let response = NSExtensionItem()

        func reply(_ value: Any) {
            response.userInfo = [messageKey: value]
        }
        func biometrics(_ value: Any) {
            var body: [String: Any] = [
                "command": command ?? "",
                "response": value,
                "timestamp": Int64(Date().timeIntervalSince1970 * 1000),
            ]
            if let id = message?["messageId"] as? Int { body["messageId"] = id }
            reply(["message": body])
        }
        func complete() {
            context.completeRequest(returningItems: [response], completionHandler: nil)
        }

        switch command {
        case "readFromClipboard":
            reply(NSPasteboard.general.string(forType: .string) ?? "")
        case "copyToClipboard":
            if let text = message?["data"] as? String {
                NSPasteboard.general.clearContents()
                NSPasteboard.general.setString(text, forType: .string)
            }
        case "showPopover":
            SFSafariApplication.getActiveWindow { window in
                window?.getToolbarItem { $0?.showPopover() }
            }
        case "downloadFile":
            save(message?["data"] as? String)
        case "sleep":
            DispatchQueue.main.asyncAfter(deadline: .now() + 10) { complete() }
            return
        case "getBiometricsStatus", "getBiometricsStatusForUser":
            biometrics(hardwareUnavailable)
        case "authenticateWithBiometrics", "unlockWithBiometricsForUser":
            biometrics(false)
        case "biometricUnlock":
            biometrics("not supported")
        case "biometricUnlockAvailable":
            biometrics("not available")
        default:
            break
        }
        complete()
    }

    private func save(_ json: String?) {
        guard let raw = json?.data(using: .utf8),
              let file = try? JSONDecoder().decode(DownloadFile.self, from: raw),
              let blob = file.blobData,
              let data = file.blobOptions?.type == "text/plain" ? blob.data(using: .utf8) : Data(base64Encoded: blob)
        else { return }
        let panel = NSSavePanel()
        panel.canCreateDirectories = true
        panel.nameFieldStringValue = file.fileName
        guard panel.runModal() == .OK, let url = panel.url else { return }
        do {
            try data.write(to: url)
        } catch {
            NSLog("TDPVault: could not save the file")
        }
    }
}
