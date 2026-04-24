import { diag, DiagConsoleLogger, DiagLogLevel } from '@opentelemetry/api';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';

let sdk: NodeSDK | null = null;

export const startTelemetry = async (): Promise<void> => {
  if (sdk) {
    return;
  }

  const serviceName = process.env.OTEL_SERVICE_NAME ?? 'fintrix-backend';
  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT;

  if (!endpoint && process.env.NODE_ENV !== 'production') {
    // In local development we keep diagnostics low-noise unless OTLP is configured.
    diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.ERROR);
  }

  sdk = new NodeSDK({
    resource: resourceFromAttributes({
      [SemanticResourceAttributes.SERVICE_NAME]: serviceName
    }),
    traceExporter: endpoint ? new OTLPTraceExporter({ url: endpoint }) : undefined,
    instrumentations: [getNodeAutoInstrumentations()]
  });

  await sdk.start();
};
