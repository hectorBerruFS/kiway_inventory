import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function DataError({ message }: { message: string }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>No se pudieron cargar los datos</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
