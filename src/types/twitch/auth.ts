export interface DefaultTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
}

export interface RefreshTokenResponse extends DefaultTokenResponse {
  refresh_token: string;
  scope: string;
}
