"use client";

export function WebhookStatus() {
  const webhookUrl = process.env.NODE_ENV === 'production' 
    ? "https://yourapp.vercel.app/api/webhooks/pco"
    : "http://localhost:3000/api/webhooks/pco";

  const handleTestWebhook = async () => {
    try {
      const response = await fetch("/api/webhooks/pco", {
        method: "GET",
      });
      const result = await response.json();
      alert(`Webhook test: ${JSON.stringify(result)}`);
    } catch (error) {
      alert(`Webhook test failed: ${error}`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h3 className="font-medium text-blue-900 mb-2">Webhook URL</h3>
        <code className="text-sm bg-white p-2 rounded border block">
          {webhookUrl}
        </code>
        <p className="text-sm text-blue-700 mt-2">
          Configure this URL in your Planning Center Online webhook settings.
        </p>
      </div>

      <div className="space-y-2">
        <h4 className="font-medium">Setup Instructions:</h4>
        <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
          <li>Go to Planning Center Online Admin → Developer</li>
          <li>Create a new webhook with the URL above</li>
          <li>Select events: Person Created, Person Updated, Group Membership Created/Deleted</li>
          <li>Set a webhook secret and add it to your .env file</li>
        </ol>
      </div>

      <button
        onClick={handleTestWebhook}
        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
      >
        Test Webhook Endpoint
      </button>
    </div>
  );
}