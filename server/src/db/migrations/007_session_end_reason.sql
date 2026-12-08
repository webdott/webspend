-- Set when the server ends a session on its own (Google access to the inbox ended). The row stays
-- until the client next calls, so it can be told why it was signed out.
alter table sessions add column ended_reason text;
