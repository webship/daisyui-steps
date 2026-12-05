@must-fail
Feature: Assertions on panels and tabs that must fail
  Each scenario asserts something that is not true on the demo site, at its last step.

  Scenario: A collapsed panel is not expanded
    Fails with: Expected the "Compost" panel to be expanded, but it is collapsed
    Given I am on "/panels.html"
    Then the "Compost" panel should be expanded

  Scenario: An expanded panel is not collapsed
    Fails with: Expected the "When do we meet?" panel to be collapsed, but it is expanded
    Given I am on "/panels.html"
    Then the "When do we meet?" panel should be collapsed

  Scenario: An accordion item does not close on itself
    Fails with: Could not collapse the "When do we meet?" panel: it is an item of an accordion
    Given I am on "/panels.html"
    When I collapse the "When do we meet?" panel

  Scenario: A text a collapsed panel holds
    Fails with: Expected the "Compost" panel to show "Turn the heap", but it is collapsed.
    Given I am on "/panels.html"
    Then the "Compost" panel should show "Turn the heap"

  Scenario: A panel that does not exist
    Fails with: Expected a panel "Pruning" on the page, but there is none.
    Given I am on "/panels.html"
    When I expand the "Pruning" panel

  Scenario: A tab that is not active
    Fails with: Expected the "South bed" tab to be active, but it is not active.
    Given I am on "/tabs.html"
    Then the "South bed" tab should be active

  Scenario: A text a hidden tab panel holds
    Fails with: Expected the panel of the "South bed" tab to show "Tomatoes", but its panel is hidden.
    Given I am on "/tabs.html"
    Then the "South bed" tab should show "Tomatoes"

  Scenario: A tab that does not exist
    Fails with: Expected a tab "Pond" on the page, but there is none.
    Given I am on "/tabs.html"
    When I switch to the "Pond" tab
