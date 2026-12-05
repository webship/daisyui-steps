@themes
Feature: Themes
  A theme controller switches daisyUI's theme with CSS; the colours a person sees change with it.

  Background:
    Given I am on "/themes.html"

  @critical
  Scenario: The theme switches to dark and back
    Then the theme should be "light"
    When I switch the theme to "Dark"
    Then the theme should be "dark"
    When I switch the theme to "Light"
    Then the theme should be "light"

  Scenario: Another light theme
    When I switch the theme to "Garden"
    Then the theme should be "garden"

  Scenario: The pages pass an accessibility audit
    Given I am on "/index.html"
    Then the page should have no serious accessibility violations
