@panels
Feature: Panels and accordions
  A daisyUI collapse opens with its checkbox, an accordion item with its radio (which closes the other). A closed
  body keeps no visible area, on 5 and on 4.

  Background:
    Given I am on "/panels.html"

  @critical
  Scenario: A panel opens and closes
    Then the "Compost" panel should be collapsed
    And the "Compost" panel should not show "Turn the heap"
    When I expand the "Compost" panel
    Then the "Compost" panel should be expanded
    And the "Compost" panel should show "Turn the heap every two weeks."
    When I collapse the "Compost" panel
    Then the "Compost" panel should be collapsed

  Scenario: Opening an accordion item closes the one that was open
    Then the "When do we meet?" panel should be expanded
    When I expand the "Where are the seeds?" panel
    Then the "Where are the seeds?" panel should be expanded
    And the "When do we meet?" panel should be collapsed
    And the "Where are the seeds?" panel should show "tin box"
