import { useLayoutEffect, useRef, useState } from 'react'
import Answer from './Answer'
import BankCase from './BankCase'
import { officeById } from './reports'
import Board from './Board'
import CaseChat from './CaseChat'
import Cases, { outcomeText } from './Cases'
import Emergency from './Emergency'
import Home from './Home'
import { usePath } from './hooks'
import { useLang } from './lang'
import More from './More'
import NightCase from './NightCase'
import PassportCase from './PassportCase'
import Place from './Place'
import ServiceList from './ServiceList'
import { useCases, useNight, usePlaces } from './store'
import TabBar, { tabs, type Tab } from './TabBar'
import TopBar from './TopBar'

export default function App() {
  const { t, say, format } = useLang()
  // Call logs name their office from the list, so the screen follows it when it comes.
  const districts = usePlaces()
  // Kept out of the address, so a shared phone's browser history does not show it.
  const [question, setQuestion] = useState('')
  const path = usePath()
  const [screen, ...rest] = path.split('/')
  const main = useRef<HTMLElement>(null)
  // A new page starts at its top; a list of more numbers opens over the same page.
  useLayoutEffect(() => {
    if (main.current) main.current.scrollTop = 0
  }, [screen, screen === 'place' ? path : rest[0]])
  const tab: Tab = screen === 'place' ? 'emergency' : (tabs.find((name) => name === screen) ?? 'home')
  const inside = screen === 'answer' || screen === 'services'
  const cases = [...useCases(), useNight()]
  const found = screen === 'cases' ? cases.find(({ id }) => String(id) === rest[0]) : undefined
  const bank = screen === 'cases' && rest[0] === 'bank'
  const passport = screen === 'cases' && rest[0] === 'passport'
  const office = screen === 'board' ? officeById(rest[0]) : undefined
  const fromHelp = rest[0] === 'help'
  const afterPlace = fromHelp ? '#/emergency/help' : '#/emergency'
  const placeBase = fromHelp ? '#/place/help' : '#/place'
  const district = screen === 'place' ? districts.find(({ id }) => id === rest[fromHelp ? 1 : 0]) : undefined
  const title = office ? say(office.name) : found ? `${t.case.services[found.situation === 'ill' ? 'ill' : found.service]} · ${outcomeText(t, found)}` : bank ? t.bank.title : passport ? t.home.passport : screen === 'services' ? t.services : screen === 'place' ? (district ? format(t.place.district, { name: say(district.name) }) : t.place.title) : tab === 'home' ? undefined : t.tabs[tab]
  // From the list an answer goes back to its section.
  const back = screen === 'answer' && rest[0] ? `#/services/${rest[0]}` : inside ? '#/' : screen === 'place' ? (district ? placeBase : afterPlace) : rest.length > 0 ? `#/${path.slice(0, path.lastIndexOf('/'))}` : undefined

  return (
    <div className="mx-auto flex h-dvh max-w-[480px] flex-col bg-white">
      <TopBar title={title} back={back} />
      {found?.situation === 'ill' ? <NightCase key={found.id} found={found} /> : found ? <CaseChat key={found.id} found={found} /> : bank ? <BankCase /> : passport ? <PassportCase /> : screen === 'answer' ? <Answer key={question} question={question} onAsk={setQuestion} /> : <main ref={main} key={screen} className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-2">
        {tab === 'home' && !inside && <Home onAsk={setQuestion} />}
        {screen === 'services' && <ServiceList key={rest[0]} first={rest[0]} onAsk={setQuestion} />}
        {screen === 'emergency' && <Emergency path={path} onAsk={setQuestion} />}
        {screen === 'place' && <Place key={district?.id} back={afterPlace} base={placeBase} district={district} />}
        {screen === 'cases' && <Cases />}
        {screen === 'board' && <Board key={rest[0]} office={office} />}
        {tab === 'more' && <More />}
      </main>}
      <TabBar active={tab} />
    </div>
  )
}
