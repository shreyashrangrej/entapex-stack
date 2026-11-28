import {
  type Choice,
  type ConfigField,
  choiceState,
  type Question,
  type StackConfig,
  visibleChoices,
} from "@entapex/stack-config";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChoiceButton } from "./choice-button";

function groupChoices(choices: Choice[]): [string, Choice[]][] {
  const groups = new Map<string, Choice[]>();
  for (const choice of choices) {
    const key = choice.group ?? "";
    groups.set(key, [...(groups.get(key) ?? []), choice]);
  }
  return [...groups.entries()];
}

interface QuestionCardProps {
  question: Question;
  config: StackConfig;
  onPick: (field: ConfigField, choiceId: string) => void;
}

export function QuestionCard({ question, config, onPick }: QuestionCardProps) {
  const multi = question.kind === "multi";
  const groups = groupChoices(visibleChoices(question.field, config));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{question.title}</CardTitle>
        <CardDescription>
          {question.hint}
          {multi ? " · pick any" : " · pick one"}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {groups.map(([group, choices]) => (
          <div key={group || "all"} className="grid gap-2">
            {group && (
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                {group}
              </p>
            )}
            <fieldset
              aria-label={group ? `${question.title}: ${group}` : question.title}
              className="m-0 grid min-w-0 gap-2 border-0 p-0 sm:grid-cols-2"
            >
              {choices.map((choice) => (
                <ChoiceButton
                  key={choice.id}
                  choice={choice}
                  multi={multi}
                  state={choiceState(config, question.field, choice)}
                  onPick={() => onPick(question.field, choice.id)}
                />
              ))}
            </fieldset>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
