import { Shell } from "./Shell";
import { CONTACT_EMAIL, NOTICE_DATE, NOTICE_VERSION } from "./legal";

export function Privacy() {
  return (
    <Shell>
      <article className="prose">
        <h1>Privacy notice</h1>
        <p className="muted">Qimuro Tech Lab, version {NOTICE_VERSION}, last updated {NOTICE_DATE}.</p>
        <p>This explains in plain language what Qimuro Academy Pro does with your information. "We" means Qimuro Tech Lab.</p>

        <h2>What we collect</h2>
        <ul>
          <li>Your email address and password. Your password is stored in scrambled form, so we cannot read it.</li>
          <li>The projects you write, and your lesson code and progress.</li>
          <li>Whether you are under 18. If you are, the name and email address of your parent or guardian.</li>
          <li>If you create a profile: your display name, headline, location and skills, and whether you chose to appear in the People directory.</li>
          <li>Your connection requests, the people you connect with or block, and any report you make about a member.</li>
          <li>Technical data. Your device keeps your work in its own browser storage so the app works offline. Our hosting providers also keep ordinary technical logs, such as your IP address, when you visit.</li>
        </ul>
        <p>We do not show ads, sell your information or use it for marketing. We do not run analytics tools at the moment. If that changes, we will update this notice.</p>

        <h2>Why we use it</h2>
        <p>To create and protect your account, save your work, sync it between your devices and show your lesson progress. For learners under 18, to involve a parent or guardian.</p>

        <h2>The People directory and connecting</h2>
        <p>If you are 18 or older, you can choose to appear in the People directory. Other signed-in members can then see your display name, headline, location and skills, and send you a nudge to connect. The directory is not visible to people who are not signed in. We never show your email address. You decide whether to accept or decline a request, and you can block or report any member at any time. Reports are reviewed by our team.</p>
        <p>Members under 18 are never shown in the directory and cannot send or receive requests through it.</p>

        <h2>Published projects</h2>
        <p>If you publish a project, a copy of its code, title and description is visible to the audience you choose: every signed-in member (members 18 and over only), or one group you are in. Members under 18 can share only with a group. Other members can read your project and copy it to their own account, and copies they have already made stay with them. You can update or unpublish a project at any time. If you leave a group or are removed from it, projects you shared with that group are unshared.</p>

        <h2>Groups</h2>
        <p>You can join a group, such as a class or club, with a code from its leader. Group leaders must be 18 or over. When you join, the other members can see your display name, and the group leader can also see how many lessons you have completed. You can leave a group at any time. A leader can remove members, close the group to new members or delete it. Groups, including how many members are under 18, can be reviewed by our team.</p>

        <h2>The AI in lessons</h2>
        <p>Some lessons let you send a short text prompt to an AI model and read its reply. When you do, your prompt is passed through our service to an AI provider (currently Groq, in the United States), which processes it under its own terms to produce the reply. We count how many requests each learner makes per day, to apply a daily limit, but we do not store your prompts or the replies. Please do not put personal information in a prompt. Signed-in learners only.</p>

        <h2>Where it is stored</h2>
        <p>Your account and synced work are stored with Supabase, in a data centre in Europe. The site is hosted by Vercel. The Python runtime is downloaded from the jsDelivr network, which can see your IP address when it does. This means your information is processed outside Kenya.</p>

        <h2>How long we keep it</h2>
        <p>Until you delete your account. You can do that at any time from the Account page. It permanently removes your account, projects, lesson progress and, if you are under 18, your guardian's details. Copies in our providers' backups may remain for a short time. Work saved only on your device stays there until you clear your browser data.</p>

        <h2>Your rights</h2>
        <p>Under Kenya's Data Protection Act, 2019, you can ask to see your information, correct it or have it deleted, and you can object to how it is used. You can also complain to the Office of the Data Protection Commissioner. To use any of these rights, write to us at the address below.</p>

        <h2>Children and young people</h2>
        <p>If you are under 18, we ask for your parent or guardian's name and email address and for their agreement before you start. We keep those details only for this purpose. We may email your parent or guardian to confirm. Parents and guardians can write to us to see or delete their child's account.</p>

        <h2>Contact</h2>
        <p>Questions or requests about your information: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>

        <h2>Changes</h2>
        <p>If we change this notice in a way that matters, we will tell you in the app and update the date and version above.</p>
      </article>
    </Shell>
  );
}
