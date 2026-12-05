@must-fail
Feature: Assertions on alerts, fields, loading and themes that must fail
  Each scenario asserts something that is not true on the demo site, at its last step.

  Scenario: An alert of another kind
    Fails with: Expected an error alert "The rain barrel is full.", but there is none.
    Given I am on "/alerts.html"
    Then I should see an error alert "The rain barrel is full."

  Scenario: An alert that is shown
    Fails with: Expected no alert "Frost", but it is shown.
    Given I am on "/alerts.html"
    Then I should not see the alert "Frost"

  Scenario: An invalid field is not shown as valid
    Fails with: Expected the "Email" field to be shown as valid, but it is shown as invalid.
    Given I am on "/form.html"
    Then the "Email" field should be shown as valid

  Scenario: A field with neither state
    Fails with: Expected the "Plot" field to be shown as invalid, but it is shown as neither valid nor invalid.
    Given I am on "/form.html"
    Then the "Plot" field should be shown as invalid

  Scenario: A message the field does not show
    Fails with: Expected the "Email" field to show the message "This name is free.", but it shows another.
    Given I am on "/form.html"
    Then the "Email" field should show the message "This name is free."

  Scenario: Another count of invalid fields
    Fails with: Expected 2 fields to be shown as invalid, but 1 is.
    Given I am on "/form.html"
    Then 2 fields should be shown as invalid

  Scenario: No spinner before the upload
    Fails with: Expected a loading spinner, but nothing is loading.
    Given I am on "/loading.html"
    Then I should see a loading spinner

  Scenario: A progress bar at another value
    Fails with: Expected the "Upload" progress bar to be at 50%, but it is at 0%.
    Given I am on "/loading.html"
    Then the "Upload" progress bar should be at 50%

  Scenario: A progress bar that is never filled
    Fails with: Expected the progress bar to reach 100%, but it is at 0%.
    Given I am on "/loading.html"
    Then the progress bar should reach 100%

  Scenario: Another theme
    Fails with: Expected the theme to be "dark", but it is "light"
    Given I am on "/themes.html"
    Then the theme should be "dark"

  Scenario: A theme the page has no controller for
    Fails with: Could not switch the theme to "Sunset": no theme controller is for it.
    Given I am on "/themes.html"
    When I switch the theme to "Sunset"

  Scenario: A page without a theme controller
    Fails with: Could not switch the theme to "Dark": the page has no theme controller.
    Given I am on "/alerts.html"
    When I switch the theme to "Dark"
