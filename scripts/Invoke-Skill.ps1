<#
.SYNOPSIS
PowerShell runner for standalone skill repository api-feature-flags-gradual-rollout.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/api-feature-flags-gradual-rollout'
)

$ErrorActionPreference = 'Stop'
$SkillId = '048'
$SkillSlug = 'api-feature-flags-gradual-rollout'
$RepoUrl = 'https://github.com/vbc-official/api-feature-flags-gradual-rollout.git'

$RequiredInputs = @(
    @{ Field = 'Flag Platform'; Detail = 'OpenFeature SDK + LaunchDarkly, Flagsmith, Unleash, or custom Redis/DB-backed evaluator.' },
    @{ Field = 'Targeting Context'; Detail = 'Evaluation attributes (user_id, tenant_id, plan_tier, region, app_version).' },
    @{ Field = 'Flag Categories'; Detail = 'Release toggles (short-lived), Ops/Kill switches (long-lived), or Experiment flags.' },
    @{ Field = 'Fallback Defaults'; Detail = 'Safe default value when the flag store is unreachable or context is missing.' }
)
$Checklist = @(
    'Typed feature flag client/OpenFeature wrapper with safe defaults.',
    'Deterministic hashing bucketing function salted by flag_key.',
    'In-memory rule sync with kill-switch verification.',
    'Flag metadata registry with owner and cleanup tracking.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Feature Flag Architecture, Percentage Rollouts, and Kill Switches'
            Category = 'Backend & API Architecture'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
