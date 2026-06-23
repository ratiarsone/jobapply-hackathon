Feature: Steps 4 to 6, outreach, form fill, final check (Phase 2 and 3)

  Scenario: InMail to the hiring manager one level up
    Given a vetted resume and the posted role
    When the tool drafts outreach
    Then it finds the hiring manager one level above the posted role and their LinkedIn URL
    And the InMail subject is "Applied for [Exact Role Title]"
    And the body is two to three sentences leading with the strongest credential for the domain
    And it reminds the human to send a blank connection request the same day

  Scenario: Form fill never fabricates
    Given a Workday form with a required field the master cannot fill
    When the tool fills the form in an isolated browser profile
    Then it leaves the field for the human and surfaces it
    And it never invents a value to satisfy the requirement

  Scenario: Form fill never submits
    Given a fully filled application
    When the tool finishes
    Then it stops at the filled form
    And it does not click submit

  Scenario: Final check before submit
    Given a filled application and the vetted resume
    When the tool runs the final check
    Then it flags any field that disagrees with the resume or drifts from the master
    And it produces a go / no-go list for the human, who submits. Gate 3.
