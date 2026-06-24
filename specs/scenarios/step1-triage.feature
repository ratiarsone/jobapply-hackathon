Feature: Step 1, discovery and triage
  Parse job-alert emails, dedupe, score every job against the user's targeting and career,
  and recommend an action per job. The agent recommends; the human sees all jobs and can
  override. The human does not assemble the apply list. Gate 1.

  Background:
    Given the targeting profile at SEARCH_CRITERIA_PATH
    And the user's master at MASTER_PATH for career and lane evidence
    And new job-alert emails fetched via local IMAP script

  Scenario: Fetch only new emails via IMAP UID tracking
    Given the script stores the highest processed IMAP UID locally
    When the script connects to the job-alerts label in EXAMINE mode
    Then it fetches only messages with a UID greater than the stored value
    And on first run with no stored UID, it processes only messages arriving from now on (with optional backfill)
    And it updates the local stored UID without modifying server read flags

  Scenario: Parse a single alert into a posting object
    When the tool reads a fetched job-alert email's text
    Then it extracts title, company, location, comp, link, and JD text
    And it produces a posting object matching contracts/posting.contract.yaml
    And when the email omits comp, the comp fields are null, not invented

  Scenario: Dedupe the same role across sources
    Given the same role appears in two alerts
    When the tool processes both
    Then the output contains one entry for that role
    And both source links are recorded on that entry

  Scenario: Enrich all fetchable postings without targeting decisions
    Given a batch of parsed thin postings from emails
    When the enrich step begins
    Then it attempts outbound JD fetching for all postings with a valid URL
    And it NEVER uses the search criteria to make early apply/skip decisions
    And it preserves the human's right to see all jobs in the scoring output

  Scenario: Fetch full JD using headless browser
    Given a posting stub with a valid URL but missing jd_text
    And the job board requires JavaScript rendering
    When the enrich step fetches the URL using Playwright with polite delays
    Then it extracts the fully rendered job description into jd_text and jd_core
    And it produces a full posting object for triage

  Scenario: Acknowledge LinkedIn scraping limitations
    Given a posting stub sourced from LinkedIn
    When the enrich step attempts to fetch the URL
    Then it anticipates LinkedIn's aggressive scraping blockers (auth walls, JS obfuscation)
    And if fetching fails, it leaves the jd_text empty rather than failing the pipeline
    And triage falls back to scoring the LinkedIn job based solely on its title and company

  Scenario: Recommend an action for every job
    Given a batch of parsed postings
    When the tool scores them against the profile and the master's lane evidence
    Then every posting carries a fit score and a recommended action of apply, consider, or skip
    And every posting carries a one-line why naming the deciding factors, not a summary
    And no posting is dropped, even a skip is shown

  Scenario: The agent produces the apply set, the human can override
    Given the tool has recommended actions for the batch
    When it presents the full list to the human
    Then the apply set is the agent's recommendation, not a list the human supplied
    And the human can change any recommendation before tailoring proceeds
    And absent an override, the recommended apply set proceeds to tailoring

  Scenario: Score and rank using user-supplied search criteria
    Given a posting that matches the user's defined title and sector preferences
    And the user's search criteria specifies a +20 weight for IC titles and +15 for financial sectors
    When the tool scores it
    Then the fit score mechanically applies the user-defined boosts
    And the recommended action is apply

  Scenario: Penalize based on user's weak lane
    Given a role whose core work matches the user's specified weak lane in their search criteria
    When the tool scores it
    Then the fit score is low and the recommended action is skip
    And the reason names the mismatched lane defined by the user

  Scenario: Penalize based on user-supplied hard rules
    Given a role at a sub-500-person startup
    And the user's search criteria specifies a -30 penalty for company_size < 500
    When the tool scores it
    Then the score mechanically applies the user-defined penalty
    And it is less likely to be recommended as apply

  Scenario: Borderline jobs are surfaced as consider, not hidden
    Given a posting that scores near the profile floor
    When the tool builds the list
    Then the posting is marked consider
    And it is shown to the human, never removed silently
