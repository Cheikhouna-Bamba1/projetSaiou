export interface SignedUploadParams {
  uploadUrl: string;
  signature: string;
  timestamp: number;
  apiKey: string;
  folder: string;
  mode: "mock" | "cloudinary";
}

export interface MediaAdapter {
  createSignedUpload(folder?: string): Promise<SignedUploadParams>;
}

/**
 * Decoupled media upload signer (#369) allowing local product development
 * without live Cloudinary secrets.
 */
export class MockMediaAdapter implements MediaAdapter {
  async createSignedUpload(folder = "dakar-dress/products"): Promise<SignedUploadParams> {
    const timestamp = Math.floor(Date.now() / 1000);
    return {
      uploadUrl: "/api/admin/media/mock-upload",
      signature: `mock_sig_${timestamp}`,
      timestamp,
      apiKey: "mock_cloudinary_key",
      folder,
      mode: "mock",
    };
  }
}

export const mediaAdapter: MediaAdapter = new MockMediaAdapter();
