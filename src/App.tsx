import { useState } from 'react'
import Home from './Home'
import { usePath } from './hooks'
import { useLang } from './lang'
import More from './More'
import TabBar, { tabs, type Tab } from './TabBar'
import TopBar from './TopBar'

export default function App() {
  const { t } = useLang()
  // Kept out of the address, so a shared phone's browser history does not show it.
  const [question, setQuestion] = useState('')
  const [screen] = usePath().split('/')
  const tab: Tab = tabs.find((name) => name === screen) ?? 'home'
  const inside = screen === 'answer' || screen === 'services'
  const title = screen === 'services' ? t.services : tab === 'home' ? undefined : t.tabs[tab]

  return (
    <div className="mx-auto flex h-dvh max-w-[480px] flex-col bg-white">
      <TopBar title={title} back={inside ? '#/' : undefined} />
      <main key={screen} className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-2">
        {tab === 'home' && !inside && <Home onAsk={setQuestion} />}
        {screen === 'answer' && question && (
          <p className="ml-auto w-fit max-w-[84%] rounded-card rounded-br-tag bg-ink px-4 py-3 text-white">{question}</p>
        )}
        {tab === 'more' && <More />}
      </main>
      <TabBar active={tab} />
    </div>
  )
}
