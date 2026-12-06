import { View } from "react-native";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Text } from "@/components/ui/text";

/**
 * Shown instead of the app while a required setting is missing, so a fresh project explains
 * what to do instead of crashing. The README's "Setup" section has the details.
 */
export function SetupNotice({
  service,
  variables,
  file = "apps/mobile/.env",
  help,
}: {
  service: string;
  variables: string[];
  file?: string;
  help?: string;
}) {
  return (
    <View className="flex-1 justify-center bg-background p-6">
      <Card>
        <CardHeader>
          <CardTitle>Connect {service}</CardTitle>
          <CardDescription>
            Add {variables.length === 1 ? "this setting" : "these settings"} to {file}, then restart
            pnpm dev.
          </CardDescription>
        </CardHeader>
        <CardContent className="gap-2">
          {variables.map((name) => (
            <Text key={name} className="font-mono text-sm">
              {name}=…
            </Text>
          ))}
          {help && <Text variant="muted">{help}</Text>}
        </CardContent>
      </Card>
    </View>
  );
}
