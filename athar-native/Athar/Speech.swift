import Foundation
import Speech
import AVFoundation

/// Native hifz listening: Arabic speech recognition on device where available.
final class HifzListener: ObservableObject {
    @Published var transcript = ""
    @Published var isListening = false
    @Published var errorText: String? = nil
    private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "ar-SA"))
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?
    private let engine = AVAudioEngine()

    func start() {
        errorText = nil
        SFSpeechRecognizer.requestAuthorization { [weak self] status in
            DispatchQueue.main.async {
                guard let self = self else { return }
                guard status == .authorized else {
                    self.errorText = "يلزم إذن التعرف على الكلام من الإعدادات."
                    return
                }
                AVAudioSession.sharedInstance().requestRecordPermission { granted in
                    DispatchQueue.main.async {
                        if granted { self.begin() }
                        else { self.errorText = "يلزم إذن الميكروفون من الإعدادات." }
                    }
                }
            }
        }
    }

    private func begin() {
        guard let recognizer = recognizer, recognizer.isAvailable else {
            errorText = "التعرف على الكلام غير متاح حاليًا على هذا الجهاز."
            return
        }
        stop()
        transcript = ""
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.record, mode: .measurement, options: .duckOthers)
        try? session.setActive(true, options: .notifyOthersOnDeactivation)
        let req = SFSpeechAudioBufferRecognitionRequest()
        req.shouldReportPartialResults = true
        if recognizer.supportsOnDeviceRecognition { req.requiresOnDeviceRecognition = true }
        request = req
        let input = engine.inputNode
        let format = input.outputFormat(forBus: 0)
        input.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in
            req.append(buffer)
        }
        engine.prepare()
        do { try engine.start() } catch {
            errorText = "تعذر تشغيل الميكروفون."
            return
        }
        isListening = true
        task = recognizer.recognitionTask(with: req) { [weak self] result, error in
            DispatchQueue.main.async {
                if let result = result {
                    self?.transcript = result.bestTranscription.formattedString
                }
                if error != nil { self?.stop() }
            }
        }
    }

    func stop() {
        if engine.isRunning {
            engine.stop()
            engine.inputNode.removeTap(onBus: 0)
        }
        request?.endAudio()
        task?.cancel()
        request = nil
        task = nil
        isListening = false
    }
}
