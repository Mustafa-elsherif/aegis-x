import { useEffect, useState } from 'react'

type Health = {
  version: string
  twin: { id: string; built_at: string }
  models: { configured: boolean; mode: 'live' | 'cached-only' }
}

type State = { kind: 'loading' } | { kind: 'ready'; health: Health } | { kind: 'error' }

export function App() {
  const [state, setState] = useState<State>({ kind: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/v1/health', { signal: controller.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Health>) : Promise.reject(new Error(String(r.status)))))
      .then((health) => setState({ kind: 'ready', health }))
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setState({ kind: 'error' })
        return err
      })
    return () => controller.abort()
  }, [])

  return (
    <main className="shell">
      <h1>AEGIS X</h1>
      <p lang="ar">
        شبكة من الوكلاء الأذكياء تحوّل البلاغات الأولى عن حادث طارئ إلى خطة استجابة موثّقة على الخريطة. القائد
        يعتمد كل إجراء.
      </p>
      <p lang="en" dir="ltr">
        A network of cooperating agents that turns the first reports of an emergency into a verified, map-based
        response plan. A human commander approves every action.
      </p>
      <section aria-live="polite" className="status">
        {state.kind === 'loading' && <p>جارٍ الاتصال بالخادم… قد يستغرق التشغيل الأول دقيقة.</p>}
        {state.kind === 'error' && <p>تعذّر الوصول إلى الخادم. حاول مرة أخرى بعد قليل.</p>}
        {state.kind === 'ready' && (
          <dl>
            <dt>الإصدار</dt>
            <dd dir="ltr">{state.health.version}</dd>
            <dt>نموذج المدينة</dt>
            <dd dir="ltr">
              {state.health.twin.id} · {state.health.twin.built_at.slice(0, 10)}
            </dd>
            <dt>النموذج اللغوي</dt>
            <dd>{state.health.models.mode === 'live' ? 'متصل' : 'استجابات مسجّلة فقط'}</dd>
          </dl>
        )}
      </section>
      <footer dir="ltr">v{__APP_VERSION__}</footer>
    </main>
  )
}
