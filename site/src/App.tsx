import { Fragment, useState } from "react"
import {
  ArrowRight, Check, CircleCheck, Copy as CopyIcon, Database, GitCompareArrows, Globe, History, ListChecks, ScanSearch, ShieldAlert, ShieldCheck, Split, Target, Undo2,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { SlicedHead } from "@/components/sliced-head"
import { areas, checklist, faqs, installs, modes, ruleExamples, steps } from "@/data"

const REPO = "https://github.com/osJerome/sentinel"
const ICONS = { GitCompareArrows, ScanSearch, ListChecks, Globe, History, Database, Undo2, Split, Target }

// Renders `backtick` segments as inline code.
function Txt({ children }: { children: string }) {
  return (
    <>
      {children.split("`").map((part, i) =>
        i % 2 ? <code key={i} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">{part}</code> : <Fragment key={i}>{part}</Fragment>,
      )}
    </>
  )
}

function CopyLine({ line }: { line: string }) {
  const [done, setDone] = useState(false)
  return (
    <div className="flex items-center gap-2 rounded-lg border bg-black/60 py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 flex-1 overflow-x-auto font-mono text-sm whitespace-nowrap">{line}</code>
      <Button variant="ghost" size="icon-sm" aria-label={`Copy: ${line}`} onClick={() => { navigator.clipboard.writeText(line); setDone(true); setTimeout(() => setDone(false), 1500) }}>
        {done ? <Check /> : <CopyIcon />}
      </Button>
    </div>
  )
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <p className="font-mono text-xs text-muted-foreground">{n}</p>
        <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
      </div>
      {children}
    </section>
  )
}

export default function App() {
  return (
    <>
      <section className="relative isolate min-h-[min(92vh,900px)] overflow-hidden bg-[#0a0c0b] text-neutral-100">
        <SlicedHead className="absolute inset-0 -z-10 h-full w-full" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-background" />
        <div className="mx-auto flex min-h-[min(92vh,900px)] max-w-5xl flex-col px-6 pt-10 pb-16">
          <header className="flex items-center justify-between">
            <span className="text-sm font-medium tracking-[0.3em] uppercase">Sentinel</span>
            <Button render={<a href={REPO} />} variant="outline" size="sm" className="bg-black/70 backdrop-blur">GitHub</Button>
          </header>
          <div className="mt-auto max-w-xl space-y-8 pt-24">
            <h1 className="text-5xl leading-[1.02] font-semibold tracking-tight sm:text-7xl">Catch the hole before it ships.</h1>
            <p className="max-w-md text-neutral-300">A security skill for AI coding agents. It checks each change against 18 questions, flags risky lines and reads git history to find what broke. Read-only: it points, you fix.</p>
            <Tabs defaultValue={installs[0].tool} className="max-w-xl">
              <TabsList>
                {installs.map((i) => <TabsTrigger key={i.tool} value={i.tool} className="px-3">{i.tool}</TabsTrigger>)}
              </TabsList>
              {installs.map((i) => (
                <TabsContent key={i.tool} value={i.tool} className="space-y-2 pt-2">
                  {i.lines.map((l) => <CopyLine key={l} line={l} />)}
                  <p className="text-xs text-neutral-400"><Txt>{i.note}</Txt></p>
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-5xl space-y-24 px-6 py-20">
        <Section n="01" title="Five modes">
          <div className="marquee group relative -mx-6 overflow-hidden px-6 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
            <div className="marquee-track flex w-max gap-4 group-hover:[animation-play-state:paused]">
              {[...modes, ...modes].map((m, i) => {
                const Icon = ICONS[m.icon]
                return (
                  <Card key={i} aria-hidden={i >= modes.length} className="w-72 shrink-0 transition-colors hover:border-foreground/30">
                    <CardHeader className="space-y-3">
                      <div className="flex size-10 items-center justify-center rounded-lg border bg-muted"><Icon className="size-5" /></div>
                      <CardTitle>{m.name}</CardTitle>
                      <CardDescription>{m.text}</CardDescription>
                    </CardHeader>
                  </Card>
                )
              })}
            </div>
          </div>
        </Section>

        <Section n="02" title="What it checks">
          <Tabs defaultValue="checklist">
            <TabsList>
              <TabsTrigger value="checklist" className="px-3">Checklist</TabsTrigger>
              <TabsTrigger value="rules" className="px-3">Risky-line rules</TabsTrigger>
            </TabsList>
            <TabsContent value="checklist" className="pt-4">
              <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {checklist.map(([ask, safe]) => (
                  <li key={ask} className="flex gap-3">
                    <CircleCheck className="mt-0.5 size-5 shrink-0 text-emerald-500" aria-hidden="true" />
                    <div><p>{ask}</p><p className="text-sm text-muted-foreground">{safe}</p></div>
                  </li>
                ))}
              </ul>
            </TabsContent>
            <TabsContent value="rules" className="space-y-6 pt-4">
              <Card>
                <CardContent className="space-y-3">
                  <div className="hidden grid-cols-[1fr_auto_auto] gap-4 text-xs text-muted-foreground sm:grid"><span>Changed line</span><span>Rule area</span><span className="w-28">Result</span></div>
                  {ruleExamples.map((r) => (
                    <div key={r.line} className="grid items-center gap-3 sm:grid-cols-[1fr_auto_auto] sm:gap-4">
                      <code className="overflow-x-auto rounded bg-muted px-2 py-1 font-mono text-sm whitespace-nowrap">{r.line}</code>
                      <div className="flex items-center gap-2"><ArrowRight className="hidden size-4 text-muted-foreground sm:block" aria-hidden="true" /><Badge variant="outline">{r.area}</Badge><ArrowRight className="hidden size-4 text-muted-foreground sm:block" aria-hidden="true" /></div>
                      <div className={`flex w-28 items-center gap-1.5 text-sm ${r.flagged ? "text-amber-400" : "text-emerald-500"}`} title={r.why}>
                        {r.flagged ? <ShieldAlert className="size-4" aria-hidden="true" /> : <ShieldCheck className="size-4" aria-hidden="true" />}
                        {r.flagged ? "Flagged" : "Passes"}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">128 test lines across seven areas. Risky lines must be flagged in their own area, safe lines nowhere.</p>
                <div className="grid gap-2 sm:grid-cols-7">
                  {areas.map(([a, bad, good]) => (
                    <div key={a} className="rounded-lg border p-3">
                      <p className="text-sm font-medium">{a}</p>
                      <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-muted" aria-label={`${bad} risky, ${good} safe`}>
                        <div className="bg-amber-400" style={{ width: `${(bad / (bad + good)) * 100}%` }} /><div className="bg-emerald-500" style={{ width: `${(good / (bad + good)) * 100}%` }} />
                      </div>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">{bad} risky · {good} safe</p>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </Section>

        <Section n="03" title="Tested on real fixes">
          <ol className="grid gap-4 md:grid-cols-4">
            {steps.map((s, i) => {
              const Icon = ICONS[s.icon]
              return (
                <li key={s.title} className="relative">
                  {i < steps.length - 1 && <div aria-hidden="true" className="absolute top-5 left-12 hidden h-px w-[calc(100%-2rem)] bg-border md:block" />}
                  <div className="relative flex size-10 items-center justify-center rounded-full border bg-background"><Icon className="size-5" /></div>
                  <p className="mt-3 font-mono text-xs text-muted-foreground">Step {i + 1}</p>
                  <p className="font-medium">{s.title}</p>
                  <p className="text-sm text-muted-foreground">{s.text}</p>
                </li>
              )
            })}
          </ol>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card><CardHeader><CardDescription>Found with Sentinel</CardDescription><CardTitle className="text-4xl">10 / 10</CardTitle></CardHeader></Card>
            <Card><CardHeader><CardDescription>Found without it</CardDescription><CardTitle className="text-4xl">10 / 10</CardTitle></CardHeader></Card>
            <Card><CardHeader><CardDescription>Extra tokens per review</CardDescription><CardTitle className="text-4xl">+11%</CardTitle></CardHeader></Card>
          </div>
          <p className="max-w-3xl text-muted-foreground"><Txt>A removed guard is easy to spot in a diff, so both runs caught all ten. This test shows Sentinel stays out of the way. It doesn't show that it finds more. Next up: bugs that come in through new code. Method and scripts are in `evals/`.</Txt></p>
        </Section>

        <Section n="04" title="Questions">
          <Accordion>
            {faqs.map(([q, a]) => (
              <AccordionItem key={q} value={q}><AccordionTrigger>{q}</AccordionTrigger><AccordionContent><Txt>{a}</Txt></AccordionContent></AccordionItem>
            ))}
          </Accordion>
        </Section>

        <Separator />
        <footer className="flex flex-wrap justify-between gap-2 pb-4 text-sm text-muted-foreground">
          <span>MIT licensed · Head: marble portrait of Caracalla, The Met, CC0</span><a className="underline" href={REPO}>osJerome/sentinel</a>
        </footer>
      </main>
    </>
  )
}
