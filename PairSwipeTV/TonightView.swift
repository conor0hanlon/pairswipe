import SwiftUI
import UIKit
import FirebaseAuth
import FirebaseCore
import CoreImage
import CoreImage.CIFilterBuiltins

private struct TonightTitle: Codable, Identifiable {
    let id, title, provider, detail: String
    let url: URL
}
private struct TonightRoom: Decodable {
    let code, phase: String
    let round, count: Int
    let matches: [TonightTitle]
    let hasMore: Bool
}
struct TonightView: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var scenePhase
    @State private var room: TonightRoom?
    @State private var busy = false
    @State private var message = ""
    @State private var apple = true
    @State private var netflix = true
    @State private var selection: TonightTitle?
    @State private var qr: UIImage?
    private var origin: String {
        "https://" + (FirebaseApp.app()?.options.projectID ?? "") + ".web.app"
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 24) {
                Text("PairSwipe Tonight").font(.largeTitle.bold())
                if let current = room {
                    if current.phase == "reveal" {
                        Text(current.matches.isEmpty ? "No shared picks this round" : "You would both watch")
                        ForEach(current.matches) { item in
                            Button("Watch " + item.title + " on " + item.provider) {
                                selection = item
                                launch(item)
                            }
                        }
                        if current.hasMore {
                            Button("Try the next batch") { perform("next") }
                        }
                    } else {
                        if let qr = qr {
                            Image(uiImage: qr).interpolation(.none).resizable()
                                .frame(width: 240, height: 240)
                                .accessibilityLabel("Scan to join this room")
                        }
                        Text("Scan with both phones, or enter this code at " + origin)
                        Text(current.code).font(.title.monospaced())
                        Text("\(current.count) of 2 phones connected")
                    }
                    if let selected = selection {
                        Text("Tonight’s pick: " + selected.title)
                        Button("Open again") { launch(selected) }
                    }
                    Button("End tonight’s session") { perform("end") }
                } else {
                    Text("Which subscriptions can you watch on this TV?")
                    Toggle("Apple TV", isOn: $apple)
                    Toggle("Netflix", isOn: $netflix)
                    Button("Invite two phones") { perform("create") }
                        .disabled(!apple && !netflix)
                    Button("Back") { dismiss() }
                }
                if !message.isEmpty { Text(message).font(.headline) }
            }
            .disabled(busy)
            .padding(60)
            .frame(maxWidth: 1280)
        }
        .task(id: room?.code) {
            guard let code = room?.code else { return }
            while !Task.isCancelled {
                do {
                    try await Task.sleep(nanoseconds: 3_000_000_000)
                    guard scenePhase == .active, !busy, room?.phase != "reveal" else { continue }
                    let update = try await request("status", code: code)
                    try Task.checkCancellation()
                    if !busy, room?.code == code, update?.round == room?.round { room = update }
                } catch is CancellationError { return }
                catch { if !Task.isCancelled { message = error.localizedDescription } }
            }
        }
    }

    private func perform(_ action: String) {
        guard !busy else { return }
        busy = true
        Task { @MainActor in
            defer { busy = false }
            do {
                let result = try await request(action, code: room?.code)
                room = result
                selection = nil
                message = ""
                if let result = result {
                    let filter = CIFilter.qrCodeGenerator()
                    filter.message = Data((origin + "/#" + result.code).utf8)
                    filter.correctionLevel = "M"
                    if let output = filter.outputImage,
                       let cg = CIContext().createCGImage(output, from: output.extent) {
                        qr = UIImage(cgImage: cg)
                    }
                } else { dismiss() }
            } catch { message = error.localizedDescription }
        }
    }

    private func request(_ action: String, code: String?) async throws -> TonightRoom? {
        guard let user = Auth.auth().currentUser,
              let url = URL(string: origin + "/api/tonight") else { throw URLError(.userAuthenticationRequired) }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let token = try await user.getIDToken()
        request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization")
        let providers = [(apple, "Apple TV"), (netflix, "Netflix")].compactMap { $0.0 ? $0.1 : nil }
        let payload: [String: Any] = ["action": action, "code": code ?? "", "round": room?.round ?? 0, "providers": providers]
        request.httpBody = try JSONSerialization.data(withJSONObject: payload)
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse, http.statusCode == 200 else {
            let reason = (try? JSONDecoder().decode([String:String].self, from: data))?["error"]
            throw NSError(domain: "PairSwipe", code: 1, userInfo: [NSLocalizedDescriptionKey: reason ?? "Tonight could not connect. Check the Firebase Hosting deployment."])
        }
        return action == "end" ? nil : try JSONDecoder().decode(TonightRoom.self, from: data)
    }

    private func launch(_ item: TonightTitle) {
        guard item.url.scheme == "https",
              ["tv.apple.com", "www.netflix.com"].contains(item.url.host ?? "") else { return }
        message = "Opening " + item.title + "…"
        UIApplication.shared.open(item.url, options: [.universalLinksOnly: true]) { opened in
            message = opened ? "" : "Open " + item.provider + " on this TV and search for “" + item.title + "”."
        }
    }
}

// The existing saved shortlist resolves through the same curated launch catalog.
struct SavedTitlePlaybackButton: View {
    let title: TVShortlistTitle
    @State private var loading = false
    @State private var feedback = ""

    var body: some View {
        VStack(alignment: .leading) {
            Button("Watch tonight") {
                guard !loading else { return }
                loading = true
                Task { @MainActor in
                    defer { loading = false }
                    do {
                        guard let project = FirebaseApp.app()?.options.projectID,
                              let endpoint = URL(string: "https://" + project + ".web.app/api/tonight"),
                              let user = Auth.auth().currentUser else { throw URLError(.userAuthenticationRequired) }
                        var request = URLRequest(url: endpoint)
                        request.httpMethod = "POST"
                        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
                        let token = try await user.getIDToken()
                        request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization")
                        request.httpBody = try JSONEncoder().encode(["action":"resolve", "title":title.title, "subtitle":title.subtitle])
                        let (data,response) = try await URLSession.shared.data(for: request)
                        guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
                        struct Resolution: Decodable { let title: TonightTitle? }
                        guard let pick = try JSONDecoder().decode(Resolution.self, from: data).title,
                              pick.url.scheme == "https",
                              ["tv.apple.com","www.netflix.com"].contains(pick.url.host ?? "") else {
                            feedback = "Search for “" + title.title + "” in your streaming app."
                            return
                        }
                        UIApplication.shared.open(pick.url, options: [.universalLinksOnly:true]) { ok in
                            feedback = ok ? "" : "Search for “" + title.title + "” in " + pick.provider + "."
                        }
                    } catch { feedback = "Could not look up this title. Try again." }
                }
            }.disabled(loading)
            if !feedback.isEmpty { Text(feedback).font(.headline) }
        }
    }
}
