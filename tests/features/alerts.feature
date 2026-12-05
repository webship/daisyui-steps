@alerts
Feature: Alerts and form fields
  daisyUI's alerts of each colour, and the states it draws on fields with the line under them.

  @critical
  Scenario: Alerts of each kind
    Given I am on "/alerts.html"
    Then I should see a success alert "The rain barrel is full."
    And I should see an error alert "The greenhouse heater has stopped."
    And I should see the info alert "The next work day is on Saturday."
    And I should see the warning alert "Frost is expected tonight."
    And I should not see the success alert "Frost"

  Scenario: Valid and invalid fields with their messages
    Given I am on "/form.html"
    Then the "Member" field should be shown as valid
    And the "Member" field should show the message "This name is free."
    And the "Email" field should be shown as invalid
    And the "Email" field should show the message "This email is not valid."
    And 1 field should be shown as invalid
