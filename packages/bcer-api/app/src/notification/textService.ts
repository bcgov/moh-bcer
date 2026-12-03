import { Logger, NotAcceptableException } from '@nestjs/common';
import { sleep } from 'src/utils/util';
import { NotificationReportDTO } from './dto/notification-report.dto';
import { NotificationDTO } from './dto/notification.dto';
import { BCERNotifyClient } from './notification.client';

export class TextService {
  private readonly apiEndpoint =
    process.env.TEXT_API_ENDPOINT || 'https://test.notify.digital.gov.bc.ca';
  private readonly apiKey = process.env.TEXT_API_KEY;
  private readonly templateId =
    process.env.TEXT_GENERIC_NOTIFICATION_TEMPLATE_ID;
  private readonly reference = process.env.TEXT_REFERENCE || 'abc123';

  private messageClient: any;

  constructor() {
    this.messageClient = new BCERNotifyClient(this.apiEndpoint, this.apiKey);
  }

  private async send(message: string, phoneNumber: string) {
    const response = await this.messageClient.sendSms(
      this.templateId,
      `${phoneNumber}`,
      {
        personalisation: {
          message,
        },
        reference: this.reference,
      },
    );
    
    Logger.log(`Status: ${response.status} ${response.statusText}`)
    Logger.log(`ConfigData: ${response.config.data}`)
  }

  async sendMessage(
    data: NotificationDTO,
    phoneNumbers: Array<string>,
  ): Promise<NotificationReportDTO> {
    const { message, title } = data;
    if (message?.length > 612) throw NotAcceptableException;
    const result = await (Promise as any).allSettled(
      phoneNumbers.map(async (phoneNumber, i) => {
        /**
         * Limiting the api request to a maximum of 0.5 per second.
         */
        await sleep(Math.floor(i * 2000));
        
        //in this case we don't want concurrency and want to make api call sequentially.
        return await this.send(message, phoneNumber);
      }),
    );

    return this.formatResult(result);
  }

  private formatResult(result: any[]): NotificationReportDTO {
    const formattedResult: NotificationReportDTO = {
      success: 0,
      fail: 0,
      errorData: [],
    };
    result.forEach(r => {
      if (r.status === 'fulfilled') {
        formattedResult.success++;
      } else {
        formattedResult.fail++;
        const responseData = r.reason?.response?.data;
        const firstError = responseData?.errors?.[0];
        const reason =
          firstError?.message ||
          (typeof firstError === 'string' ? firstError : undefined) ||
          responseData?.message ||
          (typeof responseData === 'string' ? responseData : undefined) ||
          `${r.reason}`;
        Logger.error(`Failed to send notification: ${reason}`)

        if (r.reason?.config?.data) {
          const config = JSON.parse(r.reason.config.data);
          formattedResult.errorData.push({
            recipient: config.phone_number || config.sms?.recipients?.to?.[0] || config.recipients?.to?.[0],
            message: reason,
          });
        }
      }
    });

    return formattedResult;
  }
}
