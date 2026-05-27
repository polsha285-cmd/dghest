export const Roles = ['User', 'Admin'] as const;
export type Role = (typeof Roles)[number];

export const ServerStatuses = ['Online', 'Offline'] as const;
export type ServerStatus = (typeof ServerStatuses)[number];
