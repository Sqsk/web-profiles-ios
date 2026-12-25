import SwiftUI
import WebKit
import UserNotifications

// MARK: - Model

struct WebProfile: Identifiable, Codable, Hashable {
    var id: UUID = UUID()
    var name: String
    var startURL: String
    var colorHex: String = "#888888"
    /// Name of a bundled .js resource injected at document end ("" = none).
    var bundledScript: String = ""
    /// Extra user script source injected at document end.
    var customScript: String = ""
    /// PWA manifest icon URL (filled by manifest import).
    var iconURL: String = ""
    /// PWA-like scope: keep navigation on the start host, open others externally.
    var confineToHost: Bool = false
    /// WKWebsiteDataStore identifier: cookies / localStorage / IndexedDB
    /// are fully separated per profile and persist across launches.
    var storeID: UUID = UUID()

    var scriptFingerprint: Int {
        var hasher = Hasher()
        hasher.combine(startURL)
        hasher.combine(bundledScript)
        hasher.combine(customScript)
        return hasher.finalize()
    }
}

@main
struct WebProfilesApp: App {
    @StateObject private var model = AppModel()

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(model)
                .onOpenURL { model.open(url: $0) }
        }
    }
}

final class AppModel: ObservableObject {
    @Published var profiles: [WebProfile] { didSet { save() } }
    @Published var currentID: UUID {
        didSet { UserDefaults.standard.set(currentID.uuidString, forKey: "currentProfile") }
    }
    @Published var showSwitcher = false

    init() {
        let loaded: [WebProfile]
        if let data = UserDefaults.standard.data(forKey: "profiles"),
           let decoded = try? JSONDecoder().decode([WebProfile].self, from: data),
           !decoded.isEmpty {
            loaded = decoded
        } else {
            loaded = Self.seed
        }
        profiles = loaded
        // didSet does not fire in init; without this the seed profiles
        // (and their storeIDs) are regenerated every launch, which
        // logged every account out on restart.
        if let data = try? JSONEncoder().encode(loaded) {
            UserDefaults.standard.set(data, forKey: "profiles")
        }
        let saved = UserDefaults.standard.string(forKey: "currentProfile")
            .flatMap(UUID.init(uuidString:))
        currentID = saved.flatMap { id in loaded.first { $0.id == id }?.id }
            ?? loaded[0].id
    }

    // Initial preset only; everything is editable in-app afterwards.
    static let seed: [WebProfile] = [
        WebProfile(name: "みゅー", startURL: "https://muse.ai/",
                   colorHex: "#dd4454", bundledScript: "folders"),
        WebProfile(name: "すい", startURL: "https://muse.ai/",
                   colorHex: "#3e5da1", bundledScript: "folders"),
        WebProfile(name: "ちえ", startURL: "https://muse.ai/",
                   colorHex: "#0a7357", bundledScript: "folders"),
        WebProfile(name: "えい", startURL: "https://muse.ai/",
                   colorHex: "#533b84", bundledScript: "folders"),
    ]

    var current: WebProfile {
        profiles.first { $0.id == currentID } ?? profiles[0]
    }

    private func save() {
        if let data = try? JSONEncoder().encode(profiles) {
            UserDefaults.standard.set(data, forKey: "profiles")
        }
    }

    func add(_ profile: WebProfile) {
        profiles.append(profile)
        currentID = profile.id
    }

    func update(_ profile: WebProfile) {
        guard let i = profiles.firstIndex(where: { $0.id == profile.id }) else { return }
        profiles[i] = profile
    }

    func delete(_ profile: WebProfile) {
        guard profiles.count > 1 else { return }
        profiles.removeAll { $0.id == profile.id }
        if currentID == profile.id { currentID = profiles[0].id }
        Task { try? await WKWebsiteDataStore.remove(forIdentifier: profile.storeID) }
    }

    /// webprofiles://profile/<name>
    func open(url: URL) {
        let name = url.pathComponents.filter { $0 != "/" }.first
            .flatMap { $0.removingPercentEncoding }
        if url.host == "profile", let name,
           let match = profiles.first(where: { $0.name == name }) {
            currentID = match.id
        }
    }
}

// MARK: - Views

struct ContentView: View {
    @EnvironmentObject var model: AppModel

    var body: some View {
        ZStack {
            ForEach(model.profiles) { profile in
                WebView(profile: profile)
                    .id("\(profile.id)-\(profile.scriptFingerprint)")
                    .opacity(profile.id == model.currentID ? 1 : 0)
                    .allowsHitTesting(profile.id == model.currentID)
            }
            VStack {
                Spacer()
                HStack {
                    Spacer()
                    Circle()
                        .fill(Color(hex: model.current.colorHex))
                        .frame(width: 20, height: 20)
                        .overlay(Circle().stroke(.white.opacity(0.7), lineWidth: 1))
                        .frame(width: 56, height: 56)
                        .padding(.trailing, 18)
                        .padding(.bottom, 30)
                        .contentShape(Rectangle())
                        .onTapGesture { model.showSwitcher = true }
                }
            }
        }
        .ignoresSafeArea(.container, edges: .bottom)
        .preferredColorScheme(.dark)
        .sheet(isPresented: $model.showSwitcher) {
            SwitcherView().environmentObject(model)
        }
    }
}

struct SwitcherView: View {
    @EnvironmentObject var model: AppModel
    @Environment(\.dismiss) var dismiss
    @State private var editing: WebProfile?
    @State private var adding = false

    var body: some View {
        NavigationStack {
            List {
                ForEach(model.profiles) { profile in
                    HStack {
                        if let icon = URL(string: profile.iconURL), !profile.iconURL.isEmpty {
                            AsyncImage(url: icon) { image in
                                image.resizable().scaledToFill()
                            } placeholder: {
                                Circle().fill(Color(hex: profile.colorHex))
                            }
                            .frame(width: 28, height: 28)
                            .clipShape(RoundedRectangle(cornerRadius: 6))
                        } else {
                            Circle().fill(Color(hex: profile.colorHex))
                                .frame(width: 12, height: 12)
                        }
                        VStack(alignment: .leading) {
                            Text(profile.name)
                            Text(profile.startURL)
                                .font(.caption).foregroundStyle(.secondary)
                                .lineLimit(1)
                        }
                        Spacer()
                        if profile.id == model.currentID {
                            Image(systemName: "checkmark")
                        }
                    }
                    .contentShape(Rectangle())
                    .onTapGesture {
                        model.currentID = profile.id
                        dismiss()
                    }
                    .swipeActions(edge: .trailing) {
                        Button(role: .destructive) { model.delete(profile) } label: {
                            Label("削除", systemImage: "trash")
                        }
                        Button { editing = profile } label: {
                            Label("編集", systemImage: "pencil")
                        }
                    }
                }
                .onMove { model.profiles.move(fromOffsets: $0, toOffset: $1) }
            }
            .navigationTitle("プロファイル")
            .toolbar {
                ToolbarItem(placement: .topBarLeading) { EditButton() }
                ToolbarItem(placement: .topBarTrailing) {
                    Button { adding = true } label: { Image(systemName: "plus") }
                }
                ToolbarItem(placement: .bottomBar) {
                    Button("再読み込み") {
                        NotificationCenter.default.post(
                            name: .reloadProfile, object: model.currentID)
                        dismiss()
                    }
                }
            }
            .sheet(item: $editing) { profile in
                ProfileEditView(profile: profile) { model.update($0) }
            }
            .sheet(isPresented: $adding) {
                ProfileEditView(
                    profile: WebProfile(name: "", startURL: "https://")
                ) { model.add($0) }
            }
        }
        .presentationDetents([.medium, .large])
    }
}

struct ProfileEditView: View {
    @Environment(\.dismiss) var dismiss
    @State var profile: WebProfile
    let onSave: (WebProfile) -> Void

    private let colors = ["#dd4454", "#3e5da1", "#0a7357", "#533b84",
                          "#e9780e", "#29b2a4", "#888888", "#111111"]

    var body: some View {
        NavigationStack {
            Form {
                TextField("名前", text: $profile.name)
                TextField("開始URL", text: $profile.startURL)
                    .keyboardType(.URL)
                    .autocorrectionDisabled()
                    .textInputAutocapitalization(.never)
                HStack {
                    Text("色")
                    Spacer()
                    ForEach(colors, id: \.self) { hex in
                        Circle().fill(Color(hex: hex))
                            .frame(width: 26, height: 26)
                            .overlay(Circle().stroke(
                                profile.colorHex == hex ? Color.primary : .clear,
                                lineWidth: 2))
                            .onTapGesture { profile.colorHex = hex }
                    }
                }
                Button("PWA manifestから名前・アイコン・色を取得") {
                    Task { await importManifest() }
                }
                Toggle("同一ホスト内のみ（PWAスコープ）", isOn: $profile.confineToHost)
                Picker("同梱スクリプト", selection: $profile.bundledScript) {
                    Text("なし").tag("")
                    Text("Museフォルダ拡張").tag("folders")
                }
                Section("カスタムスクリプト（document endで実行）") {
                    TextEditor(text: $profile.customScript)
                        .font(.system(.caption, design: .monospaced))
                        .frame(minHeight: 120)
                        .autocorrectionDisabled()
                        .textInputAutocapitalization(.never)
                }
            }
            .navigationTitle(profile.name.isEmpty ? "新規プロファイル" : profile.name)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("キャンセル") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("保存") { onSave(profile); dismiss() }
                        .disabled(profile.name.isEmpty ||
                                  URL(string: profile.startURL)?.host == nil)
                }
            }
        }
    }
}

extension ProfileEditView {
    /// Fetch the start page, find its PWA manifest, and fill name/icon/theme color.
    func importManifest() async {
        guard let pageURL = URL(string: profile.startURL),
              let (data, _) = try? await URLSession.shared.data(from: pageURL),
              let html = String(data: data, encoding: .utf8) else { return }
        func attr(_ pattern: String, in text: String) -> String? {
            guard let regex = try? NSRegularExpression(pattern: pattern, options: .caseInsensitive),
                  let match = regex.firstMatch(in: text, range: NSRange(text.startIndex..., in: text)),
                  match.numberOfRanges > 1,
                  let range = Range(match.range(at: 1), in: text) else { return nil }
            return String(text[range])
        }
        if let theme = attr("<meta[^>]+name=[\"']theme-color[\"'][^>]+content=[\"'](#[0-9a-fA-F]{6})", in: html) {
            await MainActor.run { profile.colorHex = theme }
        }
        guard let href = attr("<link[^>]+rel=[\"']manifest[\"'][^>]+href=[\"']([^\"']+)", in: html)
                ?? attr("<link[^>]+href=[\"']([^\"']+)[\"'][^>]+rel=[\"']manifest[\"']", in: html),
              let manifestURL = URL(string: href, relativeTo: pageURL)?.absoluteURL,
              let (mdata, _) = try? await URLSession.shared.data(from: manifestURL),
              let manifest = try? JSONSerialization.jsonObject(with: mdata) as? [String: Any]
        else { return }
        await MainActor.run {
            if profile.name.isEmpty, let name = (manifest["short_name"] ?? manifest["name"]) as? String {
                profile.name = name
            }
            if let theme = manifest["theme_color"] as? String, theme.hasPrefix("#") {
                profile.colorHex = theme
            }
            if let icons = manifest["icons"] as? [[String: Any]],
               let src = icons.last?["src"] as? String,
               let iconURL = URL(string: src, relativeTo: manifestURL)?.absoluteString {
                profile.iconURL = iconURL
            }
        }
    }
}

extension Notification.Name {
    static let reloadProfile = Notification.Name("reloadProfile")
}

extension Color {
    init(hex: String) {
        let v = UInt64(hex.dropFirst(), radix: 16) ?? 0
        self.init(red: Double((v >> 16) & 0xff) / 255,
                  green: Double((v >> 8) & 0xff) / 255,
                  blue: Double(v & 0xff) / 255)
    }
}

// MARK: - WebView

struct WebView: UIViewRepresentable {
    let profile: WebProfile

    func makeCoordinator() -> Coordinator { Coordinator(profile: profile) }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = WKWebsiteDataStore(forIdentifier: profile.storeID)
        config.allowsInlineMediaPlayback = true
        config.defaultWebpagePreferences.allowsContentJavaScript = true

        // Folder sync: profile name is the sync key on the tailnet server.
        let syncJS = "window.__folderSync = {url: 'https://9800x3d-4070tis.tailbd3cd2.ts.net', profile: '\(profile.name)'};"
        config.userContentController.addUserScript(
            WKUserScript(source: syncJS, injectionTime: .atDocumentStart,
                         forMainFrameOnly: true))
        var sources: [String] = []
        if !profile.bundledScript.isEmpty,
           let path = Bundle.main.path(forResource: profile.bundledScript, ofType: "js"),
           let source = try? String(contentsOfFile: path, encoding: .utf8) {
            sources.append(source)
        }
        if !profile.customScript.isEmpty { sources.append(profile.customScript) }
        for source in sources {
            config.userContentController.addUserScript(
                WKUserScript(source: source, injectionTime: .atDocumentEnd,
                             forMainFrameOnly: true))
        }
        // Notification bridge: sites calling the Notification API get a
        // native local notification (Web Push itself is unavailable in WKWebView).
        config.userContentController.add(context.coordinator, name: "notify")
        config.userContentController.addUserScript(WKUserScript(
            source: """
            if (!window.Notification) {
              window.Notification = class {
                static permission = 'granted';
                static requestPermission(cb) {
                  const p = Promise.resolve('granted');
                  if (cb) cb('granted');
                  return p;
                }
                constructor(title, options) {
                  window.webkit.messageHandlers.notify.postMessage({
                    title: String(title || ''),
                    body: String((options && options.body) || '')
                  });
                }
              };
            }
            """,
            injectionTime: .atDocumentStart, forMainFrameOnly: true))

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator
        webView.allowsBackForwardNavigationGestures = true
        webView.overrideUserInterfaceStyle = .dark
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        context.coordinator.webView = webView
        if let url = URL(string: profile.startURL) {
            webView.load(URLRequest(url: url))
        }
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
        func userContentController(_ controller: WKUserContentController,
                                   didReceive message: WKScriptMessage) {
            guard let dict = message.body as? [String: Any] else { return }
            let center = UNUserNotificationCenter.current()
            center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
                guard granted else { return }
                let content = UNMutableNotificationContent()
                content.title = "\(self.profile.name): \(dict["title"] as? String ?? "")"
                content.body = dict["body"] as? String ?? ""
                content.sound = .default
                content.threadIdentifier = self.profile.name
                let request = UNNotificationRequest(
                    identifier: UUID().uuidString, content: content, trigger: nil)
                center.add(request)
            }
        }

        let profile: WebProfile
        weak var webView: WKWebView?

        init(profile: WebProfile) {
            self.profile = profile
            super.init()
            NotificationCenter.default.addObserver(
                self, selector: #selector(reload),
                name: .reloadProfile, object: nil)
        }

        @objc func reload(_ note: Notification) {
            if (note.object as? UUID) == profile.id { webView?.reload() }
        }

        func webView(_ webView: WKWebView,
                     createWebViewWith configuration: WKWebViewConfiguration,
                     for navigationAction: WKNavigationAction,
                     windowFeatures: WKWindowFeatures) -> WKWebView? {
            if navigationAction.targetFrame == nil, let url = navigationAction.request.url {
                webView.load(URLRequest(url: url))
            }
            return nil
        }

        func webView(_ webView: WKWebView,
                     decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = navigationAction.request.url,
                  let scheme = url.scheme?.lowercased() else {
                decisionHandler(.allow); return
            }
            if ["http", "https"].contains(scheme), profile.confineToHost,
               navigationAction.navigationType == .linkActivated,
               url.host != URL(string: profile.startURL)?.host {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
            } else if ["http", "https", "about", "blob", "data"].contains(scheme) {
                decisionHandler(.allow)
            } else {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
            }
        }
    }
}
