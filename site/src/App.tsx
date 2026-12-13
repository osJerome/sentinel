import { Fragment, useState } from "react"
import {
  Check, CircleCheck, Copy as CopyIcon, ShieldAlert, ShieldCheck,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { SlicedHead } from "@/components/sliced-head"
import { ActionArt } from "@/components/action-art"
import { actions, areas, checklist, faqs, installs, modes, ruleExamples, steps } from "@/data"

const REPO = "https://github.com/osJerome/sentinel"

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
      <header className="border-b bg-[#0a0c0b] text-neutral-100">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <span className="text-sm font-medium tracking-[0.3em] uppercase">Sentinel</span>
          <Button render={<a href={REPO} />} variant="outline" size="sm">GitHub</Button>
        </div>
      </header>
      <section className="relative isolate min-h-[min(88vh,860px)] overflow-hidden bg-[#0a0c0b] text-neutral-100">
        <SlicedHead className="absolute inset-0 -z-10 h-full w-full" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-background" />
        <div className="mx-auto flex min-h-[min(88vh,860px)] max-w-5xl flex-col px-6 pb-16">
          <div className="mt-auto max-w-xl space-y-8 pt-[calc(min(90vw,420px)+1rem)] lg:pt-16">
            <h1 className="text-5xl leading-[1.02] font-semibold tracking-tight sm:text-7xl">Catch the hole before it ships.</h1>
            <p className="max-w-md text-neutral-300">A security skill for AI coding agents. It checks each change against 22 questions, flags risky lines and reads git history to find what broke. Read-only: it points, you fix.</p>
            <Tabs defaultValue={installs[0].tool} className="max-w-xl">
              <TabsList variant="line" className="w-full justify-start overflow-x-auto border-b border-white/10 [scrollbar-width:none] max-sm:[mask-image:linear-gradient(to_right,black_80%,transparent)]">
                {installs.map((i) => <TabsTrigger key={i.tool} value={i.tool} className="flex-none px-3 pb-2">{i.tool}</TabsTrigger>)}
              </TabsList>
              <div className="min-h-44 sm:min-h-36">
              {installs.map((i) => (
                <TabsContent key={i.tool} value={i.tool} className="space-y-2 pt-2">
                  {i.lines.map((l) => <CopyLine key={l} line={l} />)}
                  <p className="text-xs text-neutral-400"><Txt>{i.note}</Txt></p>
                </TabsContent>
              ))}
              </div>
            </Tabs>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-5xl space-y-24 px-6 py-20">
        <section className="grid gap-8 border-y py-10 md:grid-cols-[1fr_1.4fr]">
          <div className="space-y-2">
            <p className="font-mono text-xs text-muted-foreground">Why the name</p>
            <p className="text-2xl font-semibold tracking-tight">A guard posted to keep watch.</p>
          </div>
          <div className="space-y-3 text-muted-foreground">
            <p>The word comes to English through French from the Italian <em>sentinella</em>, usually traced to <em>sentire</em>, to perceive. A sentinel's job was never to fight. It was to notice first and raise the alarm.</p>
            <p>Roman camps ran on that idea. Polybius describes the night split into watches, each post given a wooden tablet with the watchword, and officers walking the line to check that nobody slept.</p>
            <p className="text-foreground">Sentinel does the same for your code: it watches every change, checks each post and raises the alarm. The fixing stays with you.</p>
          </div>
        </section>

        <Section n="01" title="Actions">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {actions.map(([verb, text]) => {
              const top = verb === "verify" // the one card that gets the full row and the badge
              return (
                <div key={verb} className={`overflow-hidden rounded-xl border transition-colors hover:border-emerald-500/50 ${top ? "border-emerald-500/60 sm:col-span-2 sm:grid sm:grid-cols-2 lg:col-span-4" : ""}`}>
                  <ActionArt verb={verb} className={`block w-full border-b bg-[#0a0c0b] ${top ? "h-44 sm:h-full sm:min-h-44 sm:border-r sm:border-b-0" : "h-32"}`} />
                  <div className={top ? "flex flex-col justify-center gap-2 p-6" : "p-4"}>
                    {top && <Badge className="bg-emerald-500 text-black">Flagship</Badge>}
                    <code className={`font-mono text-emerald-400 ${top ? "text-xl" : "text-sm"}`}>sentinel:{verb}</code>
                    <p className={`text-muted-foreground ${top ? "" : "mt-1 text-sm"}`}>{text}</p>
                    {top && <p className="text-xs text-muted-foreground">Local only: your machine, one Android emulator or iOS simulator. Physical phones are refused.</p>}
                  </div>
                </div>
              )
            })}
          </div>
          <p className="text-sm text-muted-foreground"><Txt>In Claude Code these are slash commands, like `/sentinel:spot`. In other agents, ask by name: "sentinel:spot this PR". Only `sentinel:secure` edits code, and only when you ask.</Txt></p>
        </Section>

        <Section n="02" title="Five modes">
          <div className="marquee group relative -mx-6 overflow-hidden px-6 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
            <div className="marquee-track flex w-max gap-4 group-hover:[animation-play-state:paused]">
              {[...modes, ...modes].map((m, i) => {
                const Icon = m.icon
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

        <Section n="03" title="What it checks">
          <Tabs defaultValue="checklist">
            <TabsList variant="line" className="border-b">
              <TabsTrigger value="checklist" className="flex-none px-3 pb-2">Checklist</TabsTrigger>
              <TabsTrigger value="rules" className="flex-none px-3 pb-2">Pattern scan</TabsTrigger>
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
              <p className="max-w-2xl text-muted-foreground"><Txt>Before the agent reads anything, `checks.sh` scans each changed line for patterns that are known to cause holes. Flagged lines go to the top of the review. Four example lines:</Txt></p>
              <div className="divide-y rounded-xl border">
                {ruleExamples.map((r) => (
                  <div key={r.line} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_7rem] sm:items-center sm:gap-6">
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Line in your diff</p>
                      <code className="block overflow-x-auto rounded bg-muted px-2 py-1 font-mono text-sm whitespace-nowrap">{r.line}</code>
                    </div>
                    <div className="space-y-1">
                      <Badge variant="outline">{r.area}</Badge>
                      <p className="text-sm text-muted-foreground">{r.why}</p>
                    </div>
                    <div className={`flex items-center gap-1.5 text-sm font-medium ${r.flagged ? "text-amber-400" : "text-emerald-500"}`}>
                      {r.flagged ? <ShieldAlert className="size-4" aria-hidden="true" /> : <ShieldCheck className="size-4" aria-hidden="true" />}
                      {r.flagged ? "Flagged" : "Passes"}
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">167 test lines across eight areas. Risky lines must be flagged in their own area, safe lines nowhere.</p>
                <div className="grid gap-2 sm:grid-cols-4 lg:grid-cols-8">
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

        <Section n="04" title="Tested on real fixes">
          <ol className="grid gap-4 md:grid-cols-4">
            {steps.map((s, i) => {
              const Icon = s.icon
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
          <div className="rounded-xl border p-5">
            <p className="font-medium">With Jev on every commit</p>
            <p className="mt-1 text-sm text-muted-foreground"><Txt>The commit hook asks Jev the 22 questions about each changed hunk. On the same 10 undone fixes:</Txt></p>
            <div className="mt-4 space-y-2">
              {([["Jev", 9], ["Line rules", 0]] as const).map(([who, n]) => (
                <div key={who} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-3 text-sm">
                  <span>{who}</span>
                  <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-emerald-500" style={{ width: `${n * 10}%` }} /></div>
                  <span className="font-mono text-muted-foreground">{n}/10</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">On a larger held-out set (30 real holes, 28 ordinary commits), Jev flagged 76% of the holes and 21% of the ordinary commits. The line rules flagged 3% of the holes.</p>
            <p className="mt-3 text-sm text-muted-foreground">Jev also flags about a third of safe one-line changes, so its scores are leads to read, not findings. Sentinel runs both.</p>
          </div>
          <p className="max-w-3xl text-muted-foreground"><Txt>A removed guard is easy to spot in a diff, so both runs caught all ten. This test shows Sentinel stays out of the way. It doesn't show that it finds more. Next up: bugs that come in through new code. Method and scripts are in `evals/`.</Txt></p>
        </Section>

        <Section n="05" title="Questions">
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
