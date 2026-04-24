import { context, trace } from '@opentelemetry/api';
import { query } from '../db.js';

type EventPayload = {
  userId?: string;
  eventType: string;
  requestPath?: string;
  payload?: Record<string, unknown>;
};

const getTraceId = (): string | null => {
  const span = trace.getSpan(context.active());
  return span?.spanContext().traceId ?? null;
};

export const trackEvent = async (event: EventPayload): Promise<void> => {
  try {
    await query(
      `INSERT INTO event_warehouse (user_id, event_type, request_path, trace_id, payload)
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [
        event.userId ?? null,
        event.eventType,
        event.requestPath ?? null,
        getTraceId(),
        JSON.stringify(event.payload ?? {})
      ]
    );
  } catch {
    // Event tracking should never block product flows.
  }
};
