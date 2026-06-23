Feature: Step 3, render and defensibility loop
  Render the selection, run Jobscan and the audit, surface a vetted resume. Gate 2.

  Scenario: Linter enforces parser-safe rules
    Given a tailored CV text draft
    When the resolve linter runs
    Then it strictly enforces Month YYYY date formatting
    And it ensures the real employer leads every role line
    And it checks the word count against the 1200-word limit
    And it scans for and flags any banned claims from the prose master

  Scenario: Audit catches an overclaim
    Given a line that says "led 50" where the master says "reached 150 through an 18-person team"
    When the audit runs
    Then it flags the line and names the denominator problem
    And the verdict is needs_human

  Scenario: Audit catches pre-conceding
    Given a line that undersells a verified master fact, such as "only built one AI thing"
    When the audit runs
    Then it flags the line as an underclaim
    And the verdict is needs_human

  Scenario: Jobscan as a scored judgment
    Given a rendered resume and a JD
    When the tool runs Jobscan
    Then it iterates toward a score of 75 or above
    And it only applies suggestions that pass both the score and the audit
