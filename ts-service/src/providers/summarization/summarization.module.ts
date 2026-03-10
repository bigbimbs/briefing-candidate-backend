import { Module } from '@nestjs/common';
import { GeminiSummarizationProvider } from './gemini-summarization.provider';
import {
  SUMMARIZATION_PROVIDER,
  SummarizationProvider,
} from './summarization-provider.interface';

@Module({
  providers: [
    GeminiSummarizationProvider,
    {
      provide: SUMMARIZATION_PROVIDER,
      useClass: GeminiSummarizationProvider,
    },
  ],
  exports: [SUMMARIZATION_PROVIDER],
})
export class SummarizationModule {}
