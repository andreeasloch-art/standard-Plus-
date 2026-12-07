/** Kampagnen-Code nur im Arbeitsspeicher (kein Cookie, kein localStorage/sessionStorage) */
let code: string | null = null;
export const getCampaignCode = () => code;
export const setCampaignCode = (c: string | null) => {
  code = c;
};
