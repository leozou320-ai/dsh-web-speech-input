/**
 * Browser half for dsh-web-speech-input.
 * Adds a microphone button to the left side of the conversation composer.
 */
window.__ModuleLoader__.load({
  id: 'dsh-web-speech-input',
  factory: function (require) {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
    var React = require('react')

    var CSS = [
      '.dsh-speech-input{display:inline-flex;align-items:center;gap:6px}',
      '.dsh-speech-input__button{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:8px;border:1px solid transparent;cursor:pointer;background:transparent;color:inherit;transition:background .15s ease,color .15s ease;outline:none;padding:0}',
      '.dsh-speech-input__button:hover:not(:disabled){background:rgba(128,128,128,.18)}',
      '.dsh-speech-input__button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.dsh-speech-input__button:disabled{opacity:.4;cursor:not-allowed}',
      '.dsh-speech-input__button--listening{color:#ef4444;background:rgba(239,68,68,.12);animation:dsh-speech-input-pulse 1.2s ease-out infinite}',
      '@keyframes dsh-speech-input-pulse{0%{box-shadow:0 0 0 0 rgba(239,68,68,.55)}70%{box-shadow:0 0 0 8px rgba(239,68,68,0)}100%{box-shadow:0 0 0 0 rgba(239,68,68,0)}}',
      '@media (prefers-reduced-motion:reduce){.dsh-speech-input__button--listening{animation:none}}',
      '.dsh-speech-input__status{font-size:12px;font-weight:500;color:#ef4444;white-space:nowrap}',
      '.dsh-speech-input__error{font-size:12px;font-weight:500;color:#f59e0b;white-space:nowrap}',
    ].join('\n')

    var MIC_PATH = 'M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z'
    var STOP_PATH = 'M6 6h12v12H6z'

    function icon(path, size) {
      return React.createElement(
        'svg',
        { width: size, height: size, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true' },
        React.createElement('path', { d: path }),
      )
    }

    function speechConstructor() {
      var root = typeof globalThis !== 'undefined' ? globalThis : null
      if (!root) return null
      return root.SpeechRecognition || root.webkitSpeechRecognition || null
    }

    function recognitionLanguage() {
      var documentLanguage = document.documentElement && document.documentElement.lang
      if (typeof documentLanguage === 'string' && documentLanguage.trim() !== '') return documentLanguage
      if (typeof navigator.language === 'string' && navigator.language.trim() !== '') return navigator.language
      return 'zh-CN'
    }

    function errorMessage(code) {
      if (code === 'not-allowed' || code === 'service-not-allowed') return '麦克风权限被拒绝 / Microphone permission denied'
      if (code === 'no-speech') return '未检测到语音 / No speech detected'
      if (code === 'audio-capture') return '找不到麦克风 / No microphone available'
      if (code === 'network') return '语音识别服务网络错误 / Speech service network error'
      return '语音识别出错 / Speech recognition error: ' + code
    }

    function VoiceButton(props) {
      var statusState = React.useState('idle')
      var status = statusState[0]
      var setStatus = statusState[1]
      var errorState = React.useState(null)
      var error = errorState[0]
      var setError = errorState[1]
      var recognitionRef = React.useRef(null)
      var finalRef = React.useRef('')
      var baseRef = React.useRef('')
      var actionsRef = React.useRef(null)
      actionsRef.current = props.inputActions

      React.useEffect(function () {
        return function () {
          if (recognitionRef.current) {
            try { recognitionRef.current.abort() } catch (_error) { /* already stopped */ }
          }
        }
      }, [])

      var supported = speechConstructor() !== null

      function startListening() {
        var SpeechRecognition = speechConstructor()
        if (!SpeechRecognition) {
          setStatus('unsupported')
          setError('当前浏览器不支持语音识别 / Speech recognition is unavailable')
          return
        }

        var recognition = new SpeechRecognition()
        recognition.lang = recognitionLanguage()
        recognition.continuous = true
        recognition.interimResults = true
        recognition.maxAlternatives = 1
        finalRef.current = ''
        baseRef.current = props.input && typeof props.input.draft === 'string' ? props.input.draft : ''

        recognition.onresult = function (event) {
          var interim = ''
          for (var index = event.resultIndex; index < event.results.length; index++) {
            var result = event.results[index]
            if (result.isFinal) finalRef.current += result[0].transcript
            else interim += result[0].transcript
          }
          var draft = baseRef.current + finalRef.current + interim
          if (actionsRef.current && typeof actionsRef.current.setDraft === 'function') {
            actionsRef.current.setDraft(draft)
          }
        }
        recognition.onend = function () {
          setStatus('idle')
          recognitionRef.current = null
        }
        recognition.onerror = function (event) {
          var code = event && event.error ? event.error : 'unknown'
          setError(errorMessage(code))
          setStatus('idle')
          recognitionRef.current = null
        }

        recognitionRef.current = recognition
        setStatus('listening')
        setError(null)
        try {
          recognition.start()
        } catch (startError) {
          setError('启动语音失败 / Failed to start: ' + (startError && startError.message ? startError.message : String(startError)))
          setStatus('idle')
          recognitionRef.current = null
        }
      }

      function stopListening() {
        if (!recognitionRef.current) return
        try { recognitionRef.current.stop() } catch (_error) { /* already stopped */ }
      }

      var listening = status === 'listening'
      var title = supported
        ? (listening ? '停止语音输入 / Stop voice input' : '语音输入 / Voice input')
        : '当前浏览器不支持语音识别 / Speech recognition is unavailable'

      return React.createElement(
        'div',
        { className: 'dsh-speech-input' },
        React.createElement(
          'button',
          {
            type: 'button',
            className: 'dsh-speech-input__button' + (listening ? ' dsh-speech-input__button--listening' : ''),
            onClick: listening ? stopListening : startListening,
            disabled: !supported,
            title: title,
            'aria-label': title,
            'aria-pressed': listening,
          },
          listening ? icon(STOP_PATH, 14) : icon(MIC_PATH, 18),
        ),
        listening ? React.createElement('span', { className: 'dsh-speech-input__status' }, '语音模式 / Listening') : null,
        error ? React.createElement('span', { className: 'dsh-speech-input__error', role: 'status' }, error) : null,
      )
    }

    exports.name = 'dsh-web-speech-input'
    exports.inject = ['slots']
    exports.apply = function (ctx) {
      ctx.effect(function () {
        var style = document.createElement('style')
        style.setAttribute('data-plugin-css', 'dsh-web-speech-input')
        style.textContent = CSS
        document.head.append(style)
        return function () { style.remove() }
      }, 'dsh-web-speech-input: styles')

      ctx.slots.inject('conversation.input.left', function () {
        return ctx.slots.register(
          { name: 'conversation.input.left', id: 'speech-input', order: 10, label: '语音输入 / Voice input' },
          function (props) { return React.createElement(VoiceButton, props) },
        )
      })
    }
    return module.exports
  },
})
