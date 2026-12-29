"use client";

import * as Yup from "yup";
import { brand } from "@/config/brand";
import FormInput from "../form/FormInput";
import FormSelect from "../form/FormSelect";
import FormTextarea from "../form/FormTextarea";
import FormikForm from "../form/FormikForm";
import SubmitButton from "../form/SubmitButton";

const subjects = ["General enquiry", "Rooms and booking", "Payments", "Something else"];

const schema = Yup.object({
  name: Yup.string().trim().required("Enter your name"),
  message: Yup.string().trim().required("Write a message"),
});

/** Opens the visitor's own email app with the message filled in. */
export default function ContactForm() {
  return (
    <FormikForm
      initialValues={{ name: "", subject: subjects[0], message: "" }}
      validationSchema={schema}
      onSubmit={({ name, subject, message }) => {
        const query = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${message}\n\n${name}`)}`;
        window.location.href = `mailto:${brand.contact.email}?${query}`;
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <FormInput name="name" label="Your name" autoComplete="name" />
        <FormSelect
          name="subject"
          label="Subject"
          options={subjects.map((value) => ({ value, label: value }))}
        />
      </div>
      <FormTextarea name="message" label="Message" rows={6} />
      <SubmitButton>Write email</SubmitButton>
      <p className="text-xs text-on-surface-variant">
        This opens your email app so you can check the message and send it.
      </p>
    </FormikForm>
  );
}
