import * as p from "@clack/prompts";
import {
  AUTOPILOT_REQUIRES,
  choiceState,
  isQuestionVisible,
  normalizeConfig,
  QUESTIONS,
  resolveConfig,
  type StackInput,
  visibleChoices,
} from "@entapex/stack-config";

/**
 * Asks every question that wasn't answered by a flag, in the shared order.
 * Questions that don't apply to the answers so far are skipped.
 * Returns null if the user cancels.
 */
export async function askMissing(given: StackInput): Promise<StackInput | null> {
  const answers: StackInput = { ...given };

  for (const question of QUESTIONS) {
    const { field } = question;
    if (answers[field] !== undefined) continue;
    const config = normalizeConfig(answers);

    if (field === "name") {
      const value = await p.text({
        message: question.title,
        placeholder: config.name,
        defaultValue: config.name,
        validate: (raw) => {
          if (!raw) return undefined;
          const problem = resolveConfig({ name: raw }).problems[0];
          return problem?.message;
        },
      });
      if (p.isCancel(value)) return null;
      answers.name = value;
      continue;
    }

    if (!isQuestionVisible(field, config)) continue;

    const choices = visibleChoices(field, config).filter((c) => !c.locked);
    const options = choices.map((c) => {
      const state = choiceState(config, field, c);
      return {
        value: c.id,
        label: c.label,
        hint: c.soon
          ? "coming soon"
          : state.isDefault
            ? `${c.description} · default`
            : c.description,
        disabled: c.soon === true,
      };
    });

    if (question.kind === "single") {
      const value = await p.select({
        message: `${question.title} ${dim(question.hint)}`,
        options,
        initialValue: config[field] as string,
      });
      if (p.isCancel(value)) return null;
      answers[field] = value;
    } else {
      const message =
        field === "plugins"
          ? `${question.title} ${dim("entapex-core and project skills are always installed")}`
          : `${question.title} ${dim(question.hint)}`;
      const value = await p.multiselect({
        message,
        options,
        initialValues: config[field] as string[],
        required: field !== "plugins",
      });
      if (p.isCancel(value)) return null;
      answers[field] = value;
      if (field === "plugins" && value.includes("autopilot")) {
        const added = AUTOPILOT_REQUIRES.filter((dep) => !value.includes(dep));
        if (added.length) {
          p.log.info(
            `Added ${added.map((d) => `entapex-${d}`).join(", ")}, which autopilot needs.`,
          );
        }
      }
    }
  }

  return answers;
}

function dim(text: string): string {
  return `\x1b[2m(${text})\x1b[22m`;
}
