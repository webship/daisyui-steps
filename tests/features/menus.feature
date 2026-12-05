@menus
Feature: Drop-down menus
  A daisyUI drop-down menu built on <details> opens and closes with its summary; a choice the page answers to closes
  it and changes the page.

  Background:
    Given I am on "/menus.html"

  @critical
  Scenario: A menu opens and closes with its button
    Then the "Season" drop-down menu should not be shown
    When I open the "Season" drop-down menu
    Then the "Season" drop-down menu should be shown
    And the "Season" drop-down menu should show "Summer"
    When I close the "Season" drop-down menu
    Then no drop-down menu should be shown

  Scenario: A choice closes the menu and changes the page
    Then "Spring" should be active in the "Season" drop-down menu
    And "Winter" should be disabled in the "Season" drop-down menu
    When I choose "Summer" from the "Season" drop-down menu
    Then I should see "Chosen: Summer"
    And "Summer" should be active in the "Season" drop-down menu
    And "Spring" should not be active in the "Season" drop-down menu
    And the "Season" drop-down menu should not be shown
