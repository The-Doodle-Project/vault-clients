export class ServerSettings {
  disableUserRegistration: boolean;
  suppressOnboardingInterstitials: boolean;
  disableEmailVerification: boolean;
  disableOpenInviteLinkEmailVerification: boolean;
  /** TDPVault: the server only accepts single sign-on */
  tdpSsoOnly: boolean;

  constructor(data?: Partial<ServerSettings>) {
    this.disableUserRegistration = data?.disableUserRegistration ?? false;
    this.suppressOnboardingInterstitials = data?.suppressOnboardingInterstitials ?? false;
    this.disableEmailVerification = data?.disableEmailVerification ?? false;
    this.disableOpenInviteLinkEmailVerification =
      data?.disableOpenInviteLinkEmailVerification ?? false;
    this.tdpSsoOnly = data?.tdpSsoOnly ?? false;
  }
}
