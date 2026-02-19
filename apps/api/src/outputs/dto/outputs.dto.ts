import {
  IsString,
  IsOptional,
  IsArray,
  IsNumber,
  Min,
  Max,
  IsEnum,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateOutputDto {
  @ApiProperty()
  @IsString()
  promptVersionId: string;

  @ApiProperty()
  @IsString()
  content: string;

  @ApiProperty()
  @IsString()
  modelId: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  tokenCount?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  latencyMs?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 5 })
  @IsNumber()
  @Min(0)
  @Max(5)
  @IsOptional()
  score?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  evaluation?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[] = [];
}

export class UpdateOutputDto {
  @ApiPropertyOptional({ minimum: 0, maximum: 5 })
  @IsNumber()
  @Min(0)
  @Max(5)
  @IsOptional()
  score?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  evaluation?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];
}

export class OutputQueryDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  promptId?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  promptVersionId?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  modelId?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  emotion?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @ApiPropertyOptional({ default: 1 })
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  limit?: number = 20;
}
