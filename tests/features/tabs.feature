@tabs
Feature: Tabs
  daisyUI's radio tabs: the checked one shows the .tab-content after it.

  Background:
    Given I am on "/tabs.html"

  @critical
  Scenario: Each tab shows its panel
    Then the "North bed" tab should be active
    And the "North bed" tab should show "Tulips and daffodils."
    When I switch to the "South bed" tab
    Then the "South bed" tab should be active
    And the "North bed" tab should not be active
    And the "South bed" tab should show "Tomatoes and basil."
    And the "North bed" tab should not show "Tulips"

  Scenario: A tab named without regard to case
    When I switch to the "herb spiral" tab
    Then the "Herb spiral" tab should be active
