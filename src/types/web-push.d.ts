declare module "web-push" {
  export interface PushSubscription {
    endpoint: string
    keys: {
      p256dh: string
      auth: string
    }
  }

  export interface RequestOptions {
    TTL?: number
    urgency?: "very-low" | "low" | "normal" | "high"
    [key: string]: unknown
  }

  export interface WebPushApi {
    setVapidDetails(subject: string, publicKey: string, privateKey: string): void
    sendNotification(
      subscription: PushSubscription,
      payload?: string | Buffer,
      options?: RequestOptions
    ): Promise<unknown>
  }

  const webpush: WebPushApi
  export default webpush
}
