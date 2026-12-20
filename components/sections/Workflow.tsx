import { Icon } from "@/components/ui/icons";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { anchors } from "@/config/site";
import { workflowCopy } from "@/content/site";

import { WorkflowStepper } from "./WorkflowStepper";

/** Delivery workflow (design l. 568–650, ARD FR-5). Copy and icons render on the server. */
export function Workflow() {
  const steps = workflowCopy.steps.map((step) => ({
    ...step,
    icon: <Icon name={step.icon === "verified" ? "verified" : "arrow_forward"} size={18} />,
  }));
  return (
    <section
      id={anchors.workflow}
      aria-labelledby="workflow-heading"
      data-section="workflow"
      className="bg-deep-navy py-16 text-on-deep-navy lg:py-20"
    >
      <Container>
        <WorkflowStepper
          steps={steps}
          toggleOnLabel={workflowCopy.toggleOn}
          toggleOffLabel={workflowCopy.toggleOff}
          intro={
            <div className="flex max-w-2xl flex-col gap-3">
              <Eyebrow tone="warm-gold">{workflowCopy.eyebrow}</Eyebrow>
              <SectionHeading id="workflow-heading" tone="on-deep-navy">
                {workflowCopy.heading}
              </SectionHeading>
              <p className="font-body text-body-md text-pretty text-outline">{workflowCopy.body}</p>
            </div>
          }
        />
      </Container>
    </section>
  );
}
