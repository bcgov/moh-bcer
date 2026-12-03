import axios, { AxiosRequestConfig } from 'axios';

const API_PATHS = {
  sms: '/api/v1/notifysimple/sms',
  email: '/api/v1/notifysimple/email',
};

export class BCERNotifyClient {
  private readonly baseUrl: string;

  constructor(apiEndpoint: string, private readonly apiKey: string) {
    this.baseUrl = apiEndpoint.replace(/\/$/, '');
  }

  apiClient = {
    post: (path: string, data: any) => {
      const channel = path.endsWith('/sms') ? 'sms' : 'email';
      return this.post(channel, data);
    },
  };

  sendSms(templateId: string, phoneNumber: string, options: any) {
    return this.post('sms', {
      template_id: templateId,
      phone_number: phoneNumber,
      personalisation: options.personalisation,
    });
  }

  sendEmail(templateId: string, emailAddress: string, options: any) {
    return this.post('email', {
      template_id: templateId,
      email_address: emailAddress,
      personalisation: options.personalisation,
    });
  }

  private post(channel: 'sms' | 'email', data: any) {
    const payload = channel === 'sms'
      ? {
          sms: {
            recipients: { to: [data.phone_number] },
            content: { templateId: data.template_id },
          },
          params: data.personalisation,
        }
      : {
          email: {
            recipients: { to: [data.email_address] },
            content: { templateId: data.template_id },
          },
          params: data.personalisation,
        };
    const options: AxiosRequestConfig = {
      method: 'post',
      url: `${this.baseUrl}${API_PATHS[channel]}`,
      data: payload,
      headers: { 'X-API-KEY': this.apiKey },
    };

    return axios(options);
  }
}
