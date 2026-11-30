import { usePath } from './hooks'
import { useLang } from './lang'
import More from './More'
import TabBar, { tabs, type Tab } from './TabBar'
import TopBar from './TopBar'

export default function App() {
  const { t } = useLang()
  const path = usePath()
  const tab: Tab = tabs.find((name) => name === path) ?? 'home'

  return (
    <div className="mx-auto flex h-dvh max-w-[480px] flex-col bg-white">
      <TopBar title={tab === 'home' ? undefined : t.tabs[tab]} />
      <main key={tab} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {tab === 'more' && <More />}
      </main>
      <TabBar active={tab} />
    </div>
  )
}
