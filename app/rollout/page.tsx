"use client";

import * as React from "react";
import { CheckIcon, SendIcon } from "lucide-react";
import { toast } from "sonner";

import { KeyValue, Note, PageHeader, Panel, StatusChip } from "@/components/kit";
import { Field, Modal } from "@/components/modal";
import { List, ListItem } from "@/components/list";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { rolloutInputs, rolloutPhases } from "@/lib/data";

const delivery = [
  {
    t: "Cloud-hosted, nothing to install",
    m: "Port City, Baroda and any site open the same system. Each person has their own login and sees only what their role allows.",
  },
  {
    t: "Works on a phone",
    m: "Operators, store keepers and installation crews all work from a phone. Offline capture for sites with poor signal.",
  },
  {
    t: "Odoo stays or goes",
    m: "If accounts want to keep Odoo for the ledger, we push invoices to it. If not, we replace it. Your call, not ours.",
  },
  {
    t: "Remote implementation",
    m: "Configuration, data loading and training run remotely. We come on site if a phase genuinely needs it.",
  },
  {
    t: "One-time build, annual maintenance",
    m: "Licence and build once, then an AMC covering support, hosting and enhancements. Numbers come after you have marked up this prototype.",
  },
];

export default function Rollout() {
  const [done, setDone] = React.useState<string[]>([]);
  const [feedback, setFeedback] = React.useState("");
  const [fbOpen, setFbOpen] = React.useState(false);
  const [tried, setTried] = React.useState(false);

  const sendFeedback = () => {
    setTried(true);
    if (!feedback.trim() && done.length === 0) return;
    toast.success("Feedback captured", {
      description: `${done.length} scope items selected${
        feedback.trim() ? " and your note recorded" : ""
      }. Costing is quoted against the agreed scope.`,
    });
    setFeedback("");
    setTried(false);
    setFbOpen(false);
  };

  const toggle = (id: string) =>
    setDone((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));

  const total = rolloutPhases.reduce((s, p) => s + p.items.length, 0);

  return (
    <>
      <PageHeader
        title="Rollout & scope"
        lede="Cloud-hosted, so there is nothing to install in Port City or Baroda. Everyone gets a login and works from a browser or a phone — the same way they already use WhatsApp."
        actions={
          <StatusChip tone={done.length > 0 ? "run" : "muted"} dot>
            {done.length} of {total} selected
          </StatusChip>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {rolloutPhases.map((p, pi) => (
          <Panel
            key={p.phase}
            title={p.title}
            description={`${p.phase} · ${p.weeks}`}
            className={pi === 0 ? "ring-2 ring-primary/25" : undefined}
            footer={p.outcome}
          >
            <List>
              {p.items.map((item) => {
                const id = `${p.phase}-${item}`;
                return (
                  <ListItem
                    key={id}
                    title={item}
                    checked={done.includes(id)}
                    onCheckedChange={() => toggle(id)}
                  />
                );
              })}
            </List>
          </Panel>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="How it is delivered" description="No servers, no site visits by default">
          <List>
            {delivery.map((d) => (
              <ListItem key={d.t} title={d.t} description={d.m} />
            ))}
          </List>
        </Panel>

        <Panel
          title="What we need from you"
          description="Small list, big effect on the timeline"
        >
          {rolloutInputs.map((r) => (
            <KeyValue key={r.need} label={r.need} value={r.when} />
          ))}

          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => setFbOpen(true)}>
              <SendIcon /> Mark up the prototype
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                toast.success("Walkthrough requested", {
                  description:
                    "We will confirm a slot on the group WhatsApp thread.",
                })
              }
            >
              <CheckIcon /> Book the walkthrough
            </Button>
          </div>

          <div className="mt-3">
            <Note>
              Costing is quoted against the agreed scope, so the tighter your
              feedback, the sharper the number.
            </Note>
          </div>
        </Panel>
      </div>

      <Modal
        open={fbOpen}
        onOpenChange={setFbOpen}
        size="md"
        title="Mark up this prototype"
        subtitle="What to add, cut or correct. Whatever you tick in the scope list goes with it."
        onSubmit={sendFeedback}
        actions={
          <>
            <Button type="submit">
              <SendIcon /> Send feedback
            </Button>
            <Button type="button" variant="outline" onClick={() => setFbOpen(false)}>
              Cancel
            </Button>
          </>
        }
      >
        <Field
          label="Your note"
          htmlFor="fb"
          hint={`${done.length} scope items ticked.`}
          error={
            tried &&
            !feedback.trim() &&
            done.length === 0 &&
            "Write a note or tick the scope you want first."
          }
        >
          <Textarea
            id="fb"
            rows={5}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="e.g. the mug rate should be $5.50 for group, and we need a separate store for imported gift items…"
            autoFocus
          />
        </Field>
      </Modal>
    </>
  );
}
