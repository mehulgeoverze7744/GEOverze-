import { describe, expect, test } from "vitest";

import {
  isValidPersonName,
  isValidRegistrationEmail,
  personNameFieldError,
  registrationEmailFieldError,
} from "./registrationFields";

describe("person names", () => {
  test("accepts ASCII and accented letters", () => {
    expect(isValidPersonName("Mehul")).toBe(true);
    expect(isValidPersonName("Rahul")).toBe(true);
    expect(isValidPersonName("JOHN")).toBe(true);
    expect(isValidPersonName("Émile")).toBe(true);
  });

  test("rejects digits, symbols, spaces, and compound names", () => {
    expect(isValidPersonName("Mehul123")).toBe(false);
    expect(isValidPersonName("Rahul@")).toBe(false);
    expect(isValidPersonName("John#")).toBe(false);
    expect(isValidPersonName("Rahul Kumar")).toBe(false);
    expect(isValidPersonName(" Mehul")).toBe(false);
  });

  test("field errors match spec copy", () => {
    expect(personNameFieldError("Mehul123")).toBe("Please enter letters only.");
    expect(personNameFieldError("")).toBeUndefined();
    expect(personNameFieldError("", true)).toBe("Please enter letters only.");
  });
});

describe("registration email", () => {
  test("accepts common and custom domains", () => {
    expect(isValidRegistrationEmail("mehul@gmail.com")).toBe(true);
    expect(isValidRegistrationEmail("mehul.shah@gmail.com")).toBe(true);
    expect(isValidRegistrationEmail("mehul+gvrze@gmail.com")).toBe(true);
    expect(isValidRegistrationEmail("user_name@outlook.com")).toBe(true);
    expect(isValidRegistrationEmail("hello@mycompany.co.in")).toBe(true);
    expect(isValidRegistrationEmail("contact@university.edu")).toBe(true);
    expect(isValidRegistrationEmail("hello@subdomain.example.com")).toBe(true);
  });

  test("rejects malformed addresses", () => {
    expect(isValidRegistrationEmail("mehul@gmail")).toBe(false);
    expect(isValidRegistrationEmail("@gmail.com")).toBe(false);
    expect(isValidRegistrationEmail("mehul@")).toBe(false);
    expect(isValidRegistrationEmail("mehul@@gmail.com")).toBe(false);
    expect(isValidRegistrationEmail("mehul gmail.com")).toBe(false);
  });

  test("field errors", () => {
    expect(registrationEmailFieldError("mehul@gmail")).toBe("Please enter a valid email address.");
    expect(registrationEmailFieldError("mehul@gmail.com")).toBeUndefined();
  });
});
