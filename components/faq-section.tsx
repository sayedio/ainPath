"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useI18n } from "@/lib/i18n/context";

export function FaqSection() {
  const { t } = useI18n();
  const F = t.landing.faq;

  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-16 border-b border-border/50">
      <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1fr_1.7fr] lg:px-10">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="faq-title" className="text-3xl leading-tight sm:text-[2.6rem] sm:leading-[1.25]">{F.title}</h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">{F.lead}</p>
        </div>

        <div>
          <Accordion defaultValue={["advice"]} className="border-y border-border/70">
            {Object.entries(F.items).map(([id, item]) => (
              <AccordionItem key={id} value={id} className="border-border/70">
                <AccordionTrigger className="gap-5 py-5 font-serif text-lg leading-relaxed hover:text-primary hover:no-underline sm:text-xl **:data-[slot=accordion-trigger-icon]:mt-1.5">
                  <span>{item.q}</span>
                </AccordionTrigger>
                <AccordionContent className="pb-6 pr-10 text-base leading-relaxed text-muted-foreground">
                  <p>{item.a}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
