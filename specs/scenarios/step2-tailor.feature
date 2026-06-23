Feature: Step 2, tailored draft
  Read the prose master and formatting guide. Draft a CV in text. No new claims. Draft-only.

  Scenario: Draft CV using verbatim master claims that match the JD
    Given a chosen JD, a prose master at MASTER_PATH, and a formatting guide at FORMATTING_GUIDE_PATH
    When the tool tailors the resume
    Then it outputs a text draft following the formatting guide
    And every claim used is strictly verbatim from the prose master

  Scenario: A JD wants a skill not in the master
    Given a JD that requires a skill the master does not contain
    When the tool tailors the resume
    Then it does not write a line claiming that skill
    And it flags the gap for the human to add the skill to the master, with evidence, first

  Scenario: Locked rules hold during selection
    Given the JD would read better with an inflated framing
    When the tool composes the profile sentence
    Then the years clause does not attach AI to the year span
    And the ATS Company field leads with the real employer
