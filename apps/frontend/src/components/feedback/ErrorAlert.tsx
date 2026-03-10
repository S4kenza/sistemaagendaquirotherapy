type ErrorAlertProps = {
  message: string | null | undefined;
};

export default function ErrorAlert({ message }: ErrorAlertProps) {
  if (!message) return null;
  return <div className="app-alert-error">{message}</div>;
}
