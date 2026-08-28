/**
 * Reckoner Risk Layer — TE Integration
 * Cross-references bidders and entities against Reckoner's government waste/fraud findings
 *
 * Data source: frontend/data/reckoner-risk-layer.json
 * Source site: https://thereckoner.info/dashboard
 */

import reckonerData from '@/data/reckoner-risk-layer.json';

export type RiskLevel = 'critical' | 'high' | 'medium' | 'low' | 'none';

export interface ReckonerContractor {
  name: string;
  abn: string | null;
  category: string;
  total_contract_value: number;
  donation_amount: number | null;
  donation_to_contract_ratio: number | null;
  jurisdictions: string[];
  sectors: string[];
  flags: string[];
  lag_months: number | null;
  description: string;
  risk_level: RiskLevel;
  source_url: string;
}

export interface ReckonerDepartment {
  name: string;
  category: string;
  portfolio_value: number;
  jurisdictions: string[];
  flags: string[];
  description: string;
  risk_level: RiskLevel;
}

export interface ReckonerInfrastructureProject {
  name: string;
  category: string;
  blowout: number;
  jurisdiction: string;
  description: string;
  risk_level: RiskLevel;
}

export interface ReckonerData {
  name: string;
  version: string;
  description: string;
  source: string;
  last_updated: string;
  findings_count: number;
  flagged_entities: {
    contractors: ReckonerContractor[];
    departments_agencies: ReckonerDepartment[];
    infrastructure_projects: ReckonerInfrastructureProject[];
  };
  tier_mapping: Record<RiskLevel, string>;
}

export interface RiskFinding {
  type: 'contractor' | 'department' | 'infrastructure_project';
  name: string;
  category: string;
  risk_level: RiskLevel;
  description: string;
  source_url?: string;
  portfolio_value?: number;
  total_contract_value?: number;
  blowout?: number;
  flags?: string[];
}

export interface EntityAssessment {
  entity: string;
  available: boolean;
  match_count: number;
  highest_risk: RiskLevel;
  findings: RiskFinding[];
  risk_summary: string;
  action_required: string;
}

export interface BidderRiskSummary {
  bidder: string;
  risk_level: RiskLevel;
  action: string;
  findings: RiskFinding[];
}

export interface JurisdictionRiskFlag {
  project: string;
  risk: RiskLevel;
  blowout: number;
  description: string;
}

export interface RiskReport {
  source: string;
  source_url: string;
  generated_at: string;
  bidders_checked: number;
  bidders_flagged: number;
  total_findings: number;
  highest_risk_overall: RiskLevel;
  bidder_risk_summaries: BidderRiskSummary[];
  jurisdiction_risk_flags: JurisdictionRiskFlag[];
  summary: string;
}

export interface QuickFlag {
  flag: RiskLevel | 'clean';
  label: string;
  color: string;
}

const data = reckonerData as ReckonerData;
const RISK_ORDER: Record<RiskLevel, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
  none: 0,
};

function normalise(text: string): string {
  return text.toLowerCase().trim();
}

function nameMatch(haystack: string, needle: string): boolean {
  const h = normalise(haystack);
  const n = normalise(needle);
  return h.includes(n) || n.includes(h);
}

/**
 * Check an entity against the Reckoner risk layer.
 */
export function assessEntity(
  entityName: string,
  options: { abn?: string; jurisdiction?: string; sector?: string } = {}
): EntityAssessment {
  const query = normalise(entityName);
  const results: RiskFinding[] = [];

  for (const entity of data.flagged_entities.contractors) {
    if (
      nameMatch(entity.name, entityName) ||
      (options.abn && entity.abn === options.abn)
    ) {
      results.push({
        type: 'contractor',
        name: entity.name,
        category: entity.category,
        risk_level: entity.risk_level,
        total_contract_value: entity.total_contract_value,
        flags: entity.flags,
        description: entity.description,
        source_url: entity.source_url,
      });
    }
  }

  for (const entity of data.flagged_entities.departments_agencies) {
    if (nameMatch(entity.name, entityName)) {
      results.push({
        type: 'department',
        name: entity.name,
        category: entity.category,
        risk_level: entity.risk_level,
        portfolio_value: entity.portfolio_value,
        flags: entity.flags,
        description: entity.description,
      });
    }
  }

  if (options.jurisdiction) {
    for (const project of data.flagged_entities.infrastructure_projects) {
      if (project.jurisdiction === options.jurisdiction) {
        results.push({
          type: 'infrastructure_project',
          name: project.name,
          category: project.category,
          risk_level: project.risk_level,
          blowout: project.blowout,
          description: project.description,
        });
      }
    }
  }

  const highestRisk = results.reduce<RiskFinding | undefined>((max, r) => {
    if (!max) return r;
    return RISK_ORDER[r.risk_level] > RISK_ORDER[max.risk_level] ? r : max;
  }, undefined);

  const highestRiskLevel: RiskLevel = highestRisk?.risk_level || 'none';

  return {
    entity: entityName,
    available: results.length > 0,
    match_count: results.length,
    highest_risk: highestRiskLevel,
    findings: results,
    risk_summary:
      results.length > 0
        ? `Found ${results.length} Reckoner finding(s). Highest risk: ${highestRiskLevel}. ${highestRisk?.description || ''}`
        : 'No Reckoner findings for this entity.',
    action_required:
      highestRiskLevel === 'critical'
        ? 'RECOMMEND EXCLUSION — entity flagged for critical governance/fraud risk'
        : highestRiskLevel === 'high'
        ? 'FLAG FOR REVIEW — entity has significant Reckoner findings'
        : 'INFORMATIONAL — no elevated risk indicators',
  };
}

/**
 * Generate a Reckoner risk report for a list of bidders.
 */
export function generateRiskReport(
  bidders: Array<{ name: string; abn?: string }>,
  jurisdiction?: string
): RiskReport {
  const report: RiskReport = {
    source: 'Reckoner Government Waste Tracker',
    source_url: data.source,
    generated_at: new Date().toISOString(),
    bidders_checked: 0,
    bidders_flagged: 0,
    total_findings: 0,
    highest_risk_overall: 'none',
    bidder_risk_summaries: [],
    jurisdiction_risk_flags: [],
    summary: '',
  };

  for (const bidder of bidders) {
    const assessment = assessEntity(bidder.name, {
      abn: bidder.abn,
      jurisdiction,
    });

    report.bidders_checked++;
    report.total_findings += assessment.findings.length;

    if (assessment.match_count > 0) {
      report.bidders_flagged++;
    }

    report.bidder_risk_summaries.push({
      bidder: bidder.name,
      risk_level: assessment.highest_risk,
      action: assessment.action_required,
      findings: assessment.findings.map((f) => ({
        type: f.type,
        name: f.name,
        category: f.category,
        risk_level: f.risk_level,
        description: f.description?.substring(0, 150),
      })),
    });

    if (assessment.highest_risk === 'critical') {
      report.highest_risk_overall = 'critical';
    } else if (
      assessment.highest_risk === 'high' &&
      report.highest_risk_overall !== 'critical'
    ) {
      report.highest_risk_overall = 'high';
    }
  }

  if (jurisdiction) {
    for (const project of data.flagged_entities.infrastructure_projects) {
      if (project.jurisdiction === jurisdiction) {
        report.jurisdiction_risk_flags.push({
          project: project.name,
          risk: project.risk_level,
          blowout: project.blowout,
          description: project.description,
        });
      }
    }
  }

  report.summary =
    report.bidders_flagged > 0
      ? `${report.bidders_flagged} of ${report.bidders_checked} bidders have Reckoner findings (${report.total_findings} total). Highest risk: ${report.highest_risk_overall}. ${report.jurisdiction_risk_flags.length} jurisdiction-specific infrastructure risks identified.`
      : `No Reckoner findings for any of ${report.bidders_checked} bidders. Clean.`;

  return report;
}

/**
 * Quick lookup — returns a simple risk flag suitable for UI badges.
 */
export function quickFlag(
  entityName: string,
  options: { abn?: string; jurisdiction?: string; sector?: string } = {}
): QuickFlag {
  const result = assessEntity(entityName, options);
  if (!result.available) {
    return { flag: 'clean', label: 'No Reckoner flags', color: 'green' };
  }

  const levels: Record<RiskLevel, QuickFlag> = {
    critical: { flag: 'critical', label: 'Critical risk — Reckoner flagged', color: 'red' },
    high: { flag: 'high', label: 'High risk — Reckoner flagged', color: 'orange' },
    medium: { flag: 'medium', label: 'Medium risk — Reckoner finding', color: 'yellow' },
    low: { flag: 'low', label: 'Low risk — minor Reckoner finding', color: 'blue' },
    none: { flag: 'clean', label: 'No Reckoner flags', color: 'green' },
  };

  return levels[result.highest_risk] || { flag: 'clean', label: 'No Reckoner flags', color: 'green' };
}
