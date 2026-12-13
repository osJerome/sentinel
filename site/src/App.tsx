import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { areas, checklist, faqs, modes } from "@/data"
import { SlicedHead } from "@/components/sliced-head"

const REPO = "https://github.com/osJerome/sentinel"
const install = "/plugin marketplace add osJerome/sentinel\n/plugin install sentinel@sentinel"

function Copy() {
  const [done, setDone] = useState(false)
  return (
    <Button variant="outline" size="sm" aria-label="Copy install commands" onClick={() => { navigator.clipboard.writeText(install); setDone(true); setTimeout(() => setDone(false), 1500) }}>
      {done ? "Copied" : "Copy"}
    </Button>
  )
}

export default function App() {
  return (
    <>
    <section className="relative isolate min-h-[92vh] overflow-hidden bg-[#0a0c0b] text-neutral-100">
      <SlicedHead className="absolute inset-0 -z-10 h-full w-full" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-background" />
      <div className="mx-auto flex min-h-[92vh] max-w-5xl flex-col px-6 pt-10 pb-16">
        <header className="flex items-center justify-between">
          <span className="text-sm font-medium tracking-[0.3em] uppercase">Sentinel</span>
          <Button render={<a href={REPO} />} variant="outline" size="sm" className="bg-black/70 backdrop-blur">GitHub</Button>
        </header>
        <div className="mt-auto max-w-xl space-y-8 pt-24">
          <p className="text-xs font-medium tracking-[0.35em] text-neutral-400 uppercase">Security<br />review</p>
          <h1 className="stipple text-5xl leading-[1.02] font-semibold tracking-tight sm:text-7xl">Reads your diff. Reads your history.</h1>
          <p className="max-w-md text-neutral-300">A Claude Code plugin that asks 18 questions of a change, flags unsafe-looking lines and traces what broke through git. It reports. It never fixes, commits or calls live systems.</p>
          <Card className="max-w-md bg-black/60 backdrop-blur">
            <CardHeader><CardTitle>Install</CardTitle><CardDescription>Two commands in Claude Code.</CardDescription></CardHeader>
            <CardContent className="flex items-start justify-between gap-4">
              <pre className="min-w-0 overflow-x-auto text-sm leading-relaxed"><code>{install}</code></pre>
              <Copy />
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
    <main className="mx-auto max-w-5xl space-y-16 px-6 py-16">
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold tracking-tight">Five modes</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modes.map((m) => (
            <Card key={m.name}><CardHeader><CardTitle>{m.name}</CardTitle><CardDescription>{m.text}</CardDescription></CardHeader></Card>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold tracking-tight">What it checks</h2>
        <Tabs defaultValue="checklist">
          <TabsList>
            <TabsTrigger value="checklist">Checklist</TabsTrigger>
            <TabsTrigger value="rules">Unsafe-line rules</TabsTrigger>
          </TabsList>
          <TabsContent value="checklist">
            <Card><CardContent>
              <Table>
                <TableHeader><TableRow><TableHead className="w-10">#</TableHead><TableHead>Ask</TableHead><TableHead className="hidden sm:table-cell">Safe looks like</TableHead></TableRow></TableHeader>
                <TableBody>
                  {checklist.map(([n, ask, safe]) => (
                    <TableRow key={n}><TableCell>{n}</TableCell><TableCell className="whitespace-normal">{ask}</TableCell><TableCell className="hidden whitespace-normal text-muted-foreground sm:table-cell">{safe}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent></Card>
          </TabsContent>
          <TabsContent value="rules">
            <Card><CardHeader>
              <CardTitle>128 unsafe and safe example lines</CardTitle>
              <CardDescription>Each unsafe line must be flagged in its own area and each safe line nowhere. Rules work one line at a time, so a flaw spread over several lines is missed.</CardDescription>
            </CardHeader><CardContent className="flex flex-wrap gap-2">{areas.map((a) => <Badge key={a} variant="outline">{a}</Badge>)}</CardContent></Card>
          </TabsContent>
        </Tabs>
      </section>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold tracking-tight">Tested on real fixes</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Card><CardHeader><CardDescription>Public CVE fixes undone</CardDescription><CardTitle className="text-4xl">10</CardTitle></CardHeader></Card>
          <Card><CardHeader><CardDescription>Found with the skill</CardDescription><CardTitle className="text-4xl">10 / 10</CardTitle></CardHeader></Card>
          <Card><CardHeader><CardDescription>Found without it</CardDescription><CardTitle className="text-4xl">10 / 10</CardTitle></CardHeader></Card>
        </div>
        <p className="max-w-3xl text-muted-foreground">An honest reading: removing a guard is easy to spot in a diff, so a plain review also found all ten. This set shows the skill does not get in the way. It does not show the skill finds more. Harder cases are next.</p>
      </section>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold tracking-tight">Questions</h2>
        <Accordion>
          {faqs.map(([q, a]) => (
            <AccordionItem key={q} value={q}><AccordionTrigger>{q}</AccordionTrigger><AccordionContent>{a}</AccordionContent></AccordionItem>
          ))}
        </Accordion>
      </section>

      <Separator />
      <footer className="flex justify-between pb-10 text-sm text-muted-foreground">
        <span>MIT licensed · Head: Marble portrait of Caracalla, The Met, CC0</span><a className="underline" href={REPO}>osJerome/sentinel</a>
      </footer>
    </main>
    </>
  )
}
