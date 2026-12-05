@side-panels
Feature: Side panels
  daisyUI's drawer opens when its checkbox is checked (a label for it opens it) and closes with its overlay.

  Background:
    Given I am on "/side-panel.html"

  @critical
  Scenario: A side panel opens and closes
    Then the "Garden tools" side panel should not be shown
    When I open the "Garden tools" side panel
    Then the "Garden tools" side panel should be shown
    And the "Garden tools" side panel should show "Watering cans"
    When I close the "Garden tools" side panel
    Then no side panel should be shown

  Scenario: A click beside the side panel closes it
    When I open the "Garden tools" side panel
    And I click outside the "Garden tools" side panel
    Then the "Garden tools" side panel should not be shown
