import { ApiProperty } from '@nestjs/swagger';
import { PIPELINE_STAGES } from '@repo/contracts';
import { ScrapeRunDto } from './monitoring.dto';

export const STAGE_VIEW_STATUSES = [
  'idle',
  'running',
  'retrying',
  'error',
  'offline',
] as const;
export type StageViewStatus = (typeof STAGE_VIEW_STATUSES)[number];

export const CHAIN_STATES = [
  'running',
  'stalled',
  'queued',
  'idle',
  'warning',
  'error',
  'disabled',
] as const;
export type ChainState = (typeof CHAIN_STATES)[number];

export const CHAIN_SOURCES = ['site', 'open-prices'] as const;
export type ChainSource = (typeof CHAIN_SOURCES)[number];

export class StageErrorDto {
  @ApiProperty() at!: string;
  @ApiProperty() message!: string;
  @ApiProperty({ description: 'Скільки разів підряд' }) repeat!: number;
}

export class PipelineStageDto {
  @ApiProperty({ enum: PIPELINE_STAGES }) stage!: string;
  @ApiProperty({
    enum: STAGE_VIEW_STATUSES,
    description: 'offline — воркер не запущений, стадія нічого не робить',
  })
  status!: StageViewStatus;
  @ApiProperty({ type: String, nullable: true }) phase!: string | null;
  @ApiProperty({ type: Number, nullable: true }) done!: number | null;
  @ApiProperty({ type: Number, nullable: true }) total!: number | null;
  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Частка 0..1 поточної фази',
  })
  fraction!: number | null;
  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Одиниць за секунду',
  })
  rate!: number | null;
  @ApiProperty({ type: String, nullable: true }) startedAt!: string | null;
  @ApiProperty({ type: String, nullable: true }) finishedAt!: string | null;
  @ApiProperty({ type: String, nullable: true }) updatedAt!: string | null;
  @ApiProperty({ type: String, nullable: true }) summary!: string | null;
  @ApiProperty({ type: [StageErrorDto] }) errors!: StageErrorDto[];
}

export class PipelineQueuesDto {
  @ApiProperty({ description: 'scraper:tasks — запуски, що чекають парсера' })
  tasks!: number;
  @ApiProperty({ description: 'scraper:tasks:processing — у роботі парсера' })
  tasksProcessing!: number;
  @ApiProperty({ description: 'scraper:results — товари, що чекають воркера' })
  results!: number;
  @ApiProperty({ description: 'scraper:results:processing — у роботі воркера' })
  resultsProcessing!: number;
  @ApiProperty({ description: 'scraper:results:dead — не вдалося обробити' })
  dead!: number;
  @ApiProperty({ description: 'matching:requests — запити на зіставлення' })
  matchingRequests!: number;
}

export class PipelineWorkerDto {
  @ApiProperty() alive!: boolean;
  @ApiProperty({ type: String, nullable: true }) heartbeatAt!: string | null;
}

export class PipelineChainDto {
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
  @ApiProperty() countryCode!: string;
  @ApiProperty({
    enum: CHAIN_SOURCES,
    description: 'site — сайт мережі; open-prices — відкрита база Open Prices',
  })
  source!: ChainSource;
  @ApiProperty() scrapeEnabled!: boolean;
  @ApiProperty({
    enum: CHAIN_STATES,
    description:
      'stalled — запуск RUNNING без heartbeat парсера; warning — останній PARTIAL',
  })
  state!: ChainState;
  @ApiProperty({
    type: ScrapeRunDto,
    nullable: true,
    description: 'Останній запуск',
  })
  run!: ScrapeRunDto | null;
}

export class PipelineDto {
  @ApiProperty() generatedAt!: string;
  @ApiProperty({ type: PipelineWorkerDto }) worker!: PipelineWorkerDto;
  @ApiProperty({
    type: PipelineQueuesDto,
    nullable: true,
    description: 'null — Redis недоступний',
  })
  queues!: PipelineQueuesDto | null;
  @ApiProperty({ type: [PipelineStageDto] }) stages!: PipelineStageDto[];
  @ApiProperty({ type: [PipelineChainDto] }) chains!: PipelineChainDto[];
}
